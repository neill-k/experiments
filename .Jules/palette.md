## 2024-05-20 - Adding aria-busy to async action buttons
**Learning:** Screen reader users rely on explicit state announcements for asynchronous actions (like form submissions, liking a post, etc.). When a button's visual state changes to indicate loading, screen readers will not announce this change by default.
**Action:** Always add the `aria-busy={loadingState}` attribute to buttons that trigger asynchronous actions to properly communicate the loading state to screen readers.
