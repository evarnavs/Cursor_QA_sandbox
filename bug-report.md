## Pomodoro Timer – QA Bug Report

### Scope
Static QA based on `index.html`, `style.css`, and `script.js` for the Pomodoro timer single-page app.

---

### Bug 1 – Timer remains dependent on active tab / JS execution
- **Type**: Functional / Technical limitation
- **Severity**: Medium
- **Steps to reproduce**:
  1. Start a Pomodoro session.
  2. Switch to another browser tab or minimize the browser for several minutes (especially on mobile or battery-saver mode).
  3. Return to the timer tab after the scheduled end time.
- **Expected result**:
  - Timer should reflect the real-world elapsed time as closely as possible, even if the tab was backgrounded, and either:
    - Show time remaining, or
    - Show that the session has completed and auto-switched modes (with optional sound/notification).
- **Actual result**:
  - The implementation is more drift-resistant (uses `endTimestamp` and wall-clock time), but still fully depends on JS execution.
  - If the browser heavily throttles or suspends timers in the background, the countdown and auto-switching can pause until the tab becomes active again.
- **Notes**:
  - This is a technical limitation of client-only timers. Documented in the UI text (“Keep the tab open for accurate timing”) but still worth tracking as a behavior caveat.

### Notes / Non-bug Observations
- The overall implementation is robust and visually polished; most findings are accessibility/UX refinements rather than hard functional failures.
- Timer accuracy is improved compared to a naive `setInterval` implementation, but inherent browser limitations remain and should be clearly communicated in documentation or UI copy.
