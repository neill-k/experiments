## 2024-05-15 - Responsive Hidden Text Accessibility
**Learning:** Components using responsive visibility classes (like `hidden sm:inline`) on descriptive text within interactive elements (like buttons) become inaccessible to screen reader users on small viewports because the main description is removed from the accessibility tree.
**Action:** Always provide an explicit `aria-label` on the parent interactive element when relying on responsive utility classes to hide its main text conditionally.
