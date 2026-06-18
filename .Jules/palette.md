## 2024-06-18 - Conditionally Hidden Text Context Loss
**Learning:** In responsive designs where elements use classes like `hidden sm:inline` to show text only on larger viewports, icon-only buttons lose their accessible context entirely on mobile devices unless an explicit `aria-label` is provided on the parent.
**Action:** Always provide an explicit `aria-label` on buttons where the visible text is conditionally hidden via responsive utility classes, and mark any decorative children with `aria-hidden="true"`.
