## 2024-03-24 - Initial setup
**Learning:** Started tracking UX findings.
**Action:** Will monitor and log.

## 2026-06-28 - Explicit Loading States for Async Actions
**Learning:** Found that some buttons disabled during async operations didn't explicitly communicate their loading state via `aria-busy`. The `aria-busy` attribute is critical for screen readers to announce that an action is currently being processed while the button is disabled.
**Action:** Add `aria-busy={state}` alongside `disabled={state}` for all asynchronous submit or action buttons. Ensure visual text changes to indicate loading (e.g., 'Posting...') as well.
