## 2026-07-01 - Responsive Text Hidden from Screen Readers
**Learning:** Conditionally hiding descriptive text inside interactive elements on small screens (e.g. using Tailwind's `hidden sm:inline`) also removes the text from the accessibility tree, leaving icon-only buttons without an accessible name on mobile devices.
**Action:** When using viewport-based hiding for text within buttons, always ensure an explicit `aria-label` is provided on the parent element to maintain a consistent accessible name across all viewports.
