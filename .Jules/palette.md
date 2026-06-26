## 2024-06-26 - Missing Aria Labels on Action Buttons
**Learning:** The `Comments` component has a delete button that lacks an ARIA label, relying only on a `title` attribute for accessibility. Additionally, icon-only buttons need explicit `aria-label` attributes.
**Action:** Add `aria-label` to icon-only buttons like the delete button in the Comments component and any other similar buttons throughout the app.
