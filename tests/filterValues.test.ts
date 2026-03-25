import { describe, expect, it } from 'vitest';

import { filterValues } from '../src/core/filterValues';

describe('filterValues', () => {
  it('keeps only included fields', () => {
    const result = filterValues(
      {
        profile: { firstName: 'Ada', lastName: 'Lovelace' },
        password: 'secret',
      },
      { include: ['profile.firstName'] },
    );

    expect(result).toEqual({
      profile: {
        firstName: 'Ada',
      },
    });
  });

  it('removes excluded fields', () => {
    const result = filterValues(
      {
        email: 'ada@example.com',
        token: 'do-not-store',
        profile: {
          ssn: '123',
          city: 'London',
        },
      },
      { exclude: ['token', 'profile.ssn'] },
    );

    expect(result).toEqual({
      email: 'ada@example.com',
      profile: {
        city: 'London',
      },
    });
  });

  it('applies exclude after include', () => {
    const result = filterValues(
      {
        profile: {
          email: 'ada@example.com',
          secret: 'keep-out',
        },
      },
      {
        include: ['profile.email', 'profile.secret'],
        exclude: ['profile.secret'],
      },
    );

    expect(result).toEqual({
      profile: {
        email: 'ada@example.com',
      },
    });
  });
});
