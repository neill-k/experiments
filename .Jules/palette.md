## 2024-03-24 - Accessibility of icon-only buttons
**Learning:** Decorative nested elements (like SVGs) inside icon-only buttons that are properly labeled with `aria-label` can still confuse screen readers if not explicitly hidden.
**Action:** When adding an `aria-label` to an icon-only button, always ensure the inner decorative `<svg>` element has `aria-hidden="true"` to prevent redundant or confusing screen reader announcements.
