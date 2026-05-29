## 2024-05-29 - Async Button Accessibility
**Learning:** In asynchronous actions heavily reliant on external services, screen readers often don't inform users that their action was registered, leading to potential confusion.
**Action:** When adding standard interactive loading states (disabling buttons, adding spinners, changing text), also explicitly add `aria-busy={state}` so screen readers accurately announce that an operation is pending.
