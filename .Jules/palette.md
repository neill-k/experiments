## 2024-06-19 - Hidden Text Accessibility

**Learning:** When using responsive utility classes like `hidden sm:inline` to hide descriptive text on small screens, the interactive element can become unlabeled for screen readers on mobile devices.
**Action:** Always provide an explicit `aria-label` on interactive elements where the main text is conditionally hidden by viewport sizing.
