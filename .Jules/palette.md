## 2024-06-23 - Add aria-busy to async buttons
**Learning:** Asynchronous action buttons (like submit, create, revoke) lack `aria-busy` states when processing, which can leave screen reader users unaware that an action is currently underway.
**Action:** Add `aria-busy={state}` to submit or action buttons during async operations to communicate loading states.
