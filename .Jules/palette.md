## 2026-06-29 - Enhance Async Actions with ARIA Busy
**Learning:** When adding text updates (e.g., 'Posting...') to buttons during async actions, it is crucial to also include the `aria-busy={state}` attribute alongside `disabled={state}` so that screen readers can accurately convey the loading state to users.
**Action:** Always pair `disabled` state and visual text updates with `aria-busy` for asynchronous actions like form submissions or API requests.
