## 2026-06-05 - Responsive Text Hiding Needs Explicit ARIA Labels
**Learning:** When using responsive utility classes (like `hidden sm:inline`) to hide text content on smaller screens while keeping decorative elements `aria-hidden=\"true\"`, the entire button becomes empty and invisible to screen readers on mobile devices.
**Action:** Always provide an explicit `aria-label` on interactive elements where the primary descriptive text is conditionally hidden by responsive utility classes to ensure full accessibility across all viewports.
