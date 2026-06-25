## 2026-06-25 - Accessible Async Button Feedback
**Learning:** Relying solely on `disabled` state and text changes for async action buttons is insufficient for screen readers. They may silence disabled buttons or fail to announce state changes. Combining `disabled` with `aria-busy` and explicit text changes ("Posting...") explicitly communicates loading states to assistive technologies.
**Action:** Always add `aria-busy={state}` alongside `disabled={state}` and visual feedback text for primary asynchronous action buttons (e.g., form submissions or data mutations).
