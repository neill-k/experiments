## 2024-06-10 - Hidden text removing accessible name
**Learning:** Using `hidden sm:inline` on the text node of a button (e.g. in `AuthButtons.tsx` and throughout the app) completely removes the accessible name for that button on mobile screen readers because the text is `display: none` at those breakpoints.
**Action:** Always provide an explicit `aria-label` on buttons when their visible text label is conditionally hidden by responsive utility classes, and make sure any accompanying decorative icons have `aria-hidden="true"`.
