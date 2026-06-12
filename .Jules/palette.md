## 2024-06-12 - Explicit loading states for async actions

**Learning:** Async action buttons in this app often enter a disabled state during API calls (e.g. Supabase fetching or mutating data) without `aria-busy` or textual feedback updates. This leaves screen reader users without proper feedback about whether the action is actually occurring or just disabled.

**Action:** When adding or modifying buttons that perform async actions (like `post`, `delete`, `refresh`, or `generateInvite`), ensure they include `aria-busy={loadingState}` and consider updating the button text to clearly reflect the ongoing action (e.g. changing "Post" to "Posting...").
