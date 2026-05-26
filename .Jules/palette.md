## 2026-05-26 - [Auth Buttons] Add missing aria-label for mobile view
**Learning:** When text inside a button is conditionally hidden on smaller screens (e.g. `hidden sm:inline`), it's crucial to provide an explicit `aria-label` on the button itself to ensure it remains accessible to screen readers regardless of viewport size.
**Action:** Add `aria-label={email}` to the account menu trigger button in `AuthButtons.tsx`.
