## 2026-07-07 - Responsive Text Hiding requires ARIA Labels
**Learning:** When using responsive utility classes (like `hidden sm:inline`) to hide descriptive text within interactive elements (like avatar buttons) on smaller viewports, the element loses its accessible name for screen readers on those devices.
**Action:** Always provide an explicit `aria-label` on the interactive parent element to ensure it remains accessible across all viewport sizes when child text might be conditionally hidden.
