## 2024-05-24 - Initial
## 2025-02-23 - Icon-Only Button Accessibility
**Learning:** Found that icon-only buttons (like the "×" for deleting comments) often rely solely on the `title` attribute for context. While this provides a tooltip on hover for mouse users, it is insufficient for screen readers, leading to poor accessibility.
**Action:** Always ensure icon-only buttons have an explicit `aria-label` attribute, even if a `title` attribute is present.
