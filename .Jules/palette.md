
## 2024-05-18 - Form Accessibility and Async Button States
**Learning:** Standardizing explicit `htmlFor` associations on inputs and utilizing `aria-busy` properties on async action buttons in Next.js App Router forms provides immediate accessibility improvements. Without `aria-busy`, users relying on screen readers experience silent failures during network requests, leading to confusion about whether an action was triggered.
**Action:** Always include `htmlFor` on labels linked to input `id`s, and apply `aria-busy={isLoading}` to submission buttons that trigger asynchronous operations, especially those that disable themselves during processing.
