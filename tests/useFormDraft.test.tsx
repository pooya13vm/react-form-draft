import { renderHook, act, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { useFormDraft } from '../src';
import { createMemoryStorageAdapter } from './helpers';

interface ProfileFormValues {
  firstName: string;
  password: string;
  profile: {
    city: string;
  };
}

describe('useFormDraft', () => {
  it('saves a draft after the debounce window', async () => {
    vi.useFakeTimers();
    const storage = createMemoryStorageAdapter();
    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          debounceMs: 300,
        }),
      };
    });

    await act(async () => {});

    act(() => {
      result.current.form.setValue('firstName', 'Ada', { shouldDirty: true });
    });

    expect(storage.getItem('draft:profile')).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.draft.status).toBe('saved');

    const storedDraft = JSON.parse(storage.getItem('draft:profile') ?? 'null') as {
      values: { firstName: string };
    };

    expect(storedDraft.values.firstName).toBe('Ada');
    vi.useRealTimers();
  });

  it('restores automatically when autoRestore is enabled', async () => {
    const storage = createMemoryStorageAdapter({
      'draft:profile': JSON.stringify({
        version: 'v1',
        savedAt: 123,
        values: {
          firstName: 'Ada',
        },
      }),
    });

    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: 'Istanbul',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          version: 'v1',
          autoRestore: true,
        }),
      };
    });

    await waitFor(() => {
      expect(result.current.draft.status).toBe('restored');
    });

    expect(result.current.form.getValues()).toEqual({
      firstName: 'Ada',
      password: '',
      profile: {
        city: 'Istanbul',
      },
    });
  });

  it('exposes a manual restore flow when autoRestore is disabled', async () => {
    const storage = createMemoryStorageAdapter({
      'draft:profile': JSON.stringify({
        version: null,
        savedAt: 123,
        values: {
          firstName: 'Ada',
        },
      }),
    });

    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          autoRestore: false,
        }),
      };
    });

    await waitFor(() => {
      expect(result.current.draft.hasDraft).toBe(true);
    });

    expect(result.current.form.getValues().firstName).toBe('');

    act(() => {
      expect(result.current.draft.restoreDraft()).toBe(true);
    });

    expect(result.current.form.getValues().firstName).toBe('Ada');
    expect(result.current.draft.status).toBe('restored');
  });

  it('clears the draft after successful submit when enabled', async () => {
    vi.useFakeTimers();
    const storage = createMemoryStorageAdapter();
    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          debounceMs: 100,
          clearOnSubmit: true,
        }),
      };
    });

    await act(async () => {});

    act(() => {
      result.current.form.setValue('firstName', 'Ada', { shouldDirty: true });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(result.current.draft.hasDraft).toBe(true);

    await act(async () => {
      await result.current.form.handleSubmit(async () => undefined)();
    });

    expect(result.current.draft.status).toBe('cleared');

    expect(storage.getItem('draft:profile')).toBeNull();
    vi.useRealTimers();
  });

  it('supports include filters during save and restore', async () => {
    vi.useFakeTimers();
    const storage = createMemoryStorageAdapter();
    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: 'keep-default',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          debounceMs: 100,
          include: ['firstName'],
        }),
      };
    });

    await act(async () => {});

    act(() => {
      result.current.form.setValue('firstName', 'Ada', { shouldDirty: true });
      result.current.form.setValue('password', 'secret', { shouldDirty: true });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(result.current.draft.hasDraft).toBe(true);

    expect(JSON.parse(storage.getItem('draft:profile') ?? 'null')).toMatchObject({
      values: {
        firstName: 'Ada',
      },
    });

    act(() => {
      result.current.form.reset({
        firstName: '',
        password: 'keep-default',
        profile: {
          city: '',
        },
      });
      result.current.draft.restoreDraft();
    });

    expect(result.current.form.getValues()).toEqual({
      firstName: 'Ada',
      password: 'keep-default',
      profile: {
        city: '',
      },
    });
    vi.useRealTimers();
  });

  it('supports exclude filters during save', async () => {
    vi.useFakeTimers();
    const storage = createMemoryStorageAdapter();
    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          debounceMs: 100,
          exclude: ['password'],
        }),
      };
    });

    await act(async () => {});

    act(() => {
      result.current.form.setValue('firstName', 'Ada', { shouldDirty: true });
      result.current.form.setValue('password', 'secret', { shouldDirty: true });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(result.current.draft.hasDraft).toBe(true);

    const storedDraft = JSON.parse(storage.getItem('draft:profile') ?? 'null') as {
      values: { firstName: string; password?: string };
    };

    expect(storedDraft).toMatchObject({
      values: {
        firstName: 'Ada',
      },
    });
    expect(storedDraft.values.password).toBeUndefined();
    vi.useRealTimers();
  });

  it('fails safely when storage writes throw', async () => {
    vi.useFakeTimers();
    const storage = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error('write denied');
      },
      removeItem() {
        return;
      },
      isAvailable() {
        return true;
      },
    };

    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          debounceMs: 100,
        }),
      };
    });

    await act(async () => {});

    act(() => {
      result.current.form.setValue('firstName', 'Ada', { shouldDirty: true });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(result.current.draft.status).toBe('error');
    vi.useRealTimers();
  });

  it('ignores version mismatches', async () => {
    const storage = createMemoryStorageAdapter({
      'draft:profile': JSON.stringify({
        version: 'v1',
        savedAt: 123,
        values: {
          firstName: 'Ada',
        },
      }),
    });

    const { result } = renderHook(() => {
      const form = useForm<ProfileFormValues>({
        defaultValues: {
          firstName: '',
          password: '',
          profile: {
            city: '',
          },
        },
      });

      return {
        form,
        draft: useFormDraft({
          form,
          key: 'draft:profile',
          storage,
          version: 'v2',
        }),
      };
    });

    expect(result.current.draft.hasDraft).toBe(false);
    expect(result.current.form.getValues().firstName).toBe('');
  });
});
