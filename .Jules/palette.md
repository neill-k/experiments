## 2026-06-11 - Account dropdown conditional text needs aria-label
**Learning:** Components that conditionally hide text for mobile views (`hidden sm:inline`) become icon-only buttons on small screens, requiring an `aria-label` on the parent element to maintain accessibility across all viewport sizes.
**Action:** Always check responsive text utility classes on buttons and ensure an `aria-label` provides the accessible name if the text might be visually hidden.
