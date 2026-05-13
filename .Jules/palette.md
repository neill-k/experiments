## 2024-05-13 - Accessible Interactive Elements

**Learning:** When using responsive utility classes (like Tailwind's `hidden sm:inline`) to hide text content within an interactive element, the element loses its accessible name on viewports where the text is hidden. If an element's icon has `aria-hidden="true"`, it becomes completely inaccessible to screen readers on smaller screens. Additionally, asynchronous actions (like sign-in flows) need explicit `aria-busy` attributes to communicate loading states, especially since the visual loading state might just be a disabled button or spinner.

**Action:** Always provide an explicit `aria-label` on buttons or interactive components where the primary text may be responsively hidden. Always add `aria-busy={loading}` to buttons triggering asynchronous operations to ensure screen reader users are notified that a background process is ongoing.
