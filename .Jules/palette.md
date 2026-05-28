## 2026-05-28 - Adding accessibility attributes for async buttons and icons
**Learning:** Screen readers might not correctly interpret the state of buttons undergoing async operations without explicit attributes like `aria-busy`, and decorative SVGs inside buttons can cause confusion if not explicitly hidden.
**Action:** Always add `aria-busy={loading}` to buttons that perform async actions and `aria-hidden="true"` to decorative inner elements like SVGs.
