# Architecture Notes

## Key Design Decisions

- The public API is centered on a single `useFormDraft` hook because the MVP is intentionally optimized for React Hook Form usage.
- Drafts are stored as structured records with `version`, `savedAt`, and `values` so restore logic can safely reject stale or malformed data.
- Storage is abstracted behind a small synchronous adapter interface. The default adapter uses safe localStorage access, but the hook and core helpers do not depend on browser globals directly.
- Include and exclude filters support nested dot-paths. `include` runs first, then `exclude` trims that subset. This keeps the rules predictable.
- Restore merges persisted values into the current form snapshot instead of replacing the entire object. That avoids wiping excluded or non-persisted fields during restore.

## Tradeoffs

- The MVP is intentionally tied to React Hook Form types rather than introducing a broader generic form abstraction. That keeps the API smaller and the implementation clearer.
- Storage is synchronous because localStorage is synchronous. Async adapters such as IndexedDB are postponed to avoid complicating the hook contract in v1.0.
- Equality checks are implemented internally for JSON-like values rather than pulling in a deep comparison dependency. This keeps runtime weight low.
- The hook does not attempt multi-tab coordination yet. Draft state is scoped to the current tab lifecycle except for storage persistence itself.

## Security Considerations

- Browser storage is not secure for secrets. The package does not encrypt data and does not claim otherwise.
- The README documents explicit exclusions for sensitive fields such as passwords, tokens, SSNs, and card data.
- The package never performs network requests, telemetry, analytics, or dynamic code execution.
- All storage access is wrapped so storage failures do not crash the host application.

## Intentionally Postponed To v1.1

- `sessionStorage` adapter
- examples for custom adapters
- multi-tab synchronization through the `storage` event
- before-unload and route-leave helpers
- richer draft metadata and change tracking
- field-level transforms and alternative serializers
- IndexedDB exploration for large drafts
