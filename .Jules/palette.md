## 2024-05-24 - Screen Reader Accessibility in Responsive Components
**Learning:** When text content (like an email address) is hidden using responsive utility classes (e.g., `hidden sm:inline`) for mobile viewports, the element becomes completely inaccessible to screen readers on those devices if there are no other descriptive text nodes.
**Action:** Always provide an explicit `aria-label` on interactive elements (such as buttons) that rely on conditionally hidden text, ensuring context remains available to assistive technologies regardless of viewport size.
