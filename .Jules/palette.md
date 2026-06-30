
## 2026-06-30 - Communicating async state with aria-busy
**Learning:** In highly interactive components like Comments or Hard Question inputs, using `aria-busy` alongside inline text changes (e.g., 'Post' -> 'Posting...' or 'Submit' -> 'Processing...') effectively communicates async state to screen readers without causing layout shifts or requiring complex spinner components.
**Action:** Standardize on `aria-busy={state}` for all form submission and destructive action buttons.
