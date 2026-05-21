## 2024-05-21 - Accessible Labels for Responsively Hidden Text
**Learning:** When text inside an interactive element is conditionally hidden using responsive utility classes like `hidden sm:inline`, screen readers on small viewports will not announce the text. If the element only contains this text and an `aria-hidden` icon or avatar on mobile, it will be completely unlabelled.
**Action:** Always provide an explicit `aria-label` on buttons or links where the primary descriptive text is responsively hidden.
