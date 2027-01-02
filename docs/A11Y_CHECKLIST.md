# Accessibility Audit Checklist

Run this on the parts you changed before opening a UI pull request. It takes about 10 minutes with a keyboard, your browser's DevTools and a screen reader (NVDA on Windows, VoiceOver on macOS).

- [ ] **1. Keyboard only.** Reach and use every control with `Tab`, `Shift+Tab`, `Enter`, `Space` and the arrow keys. Nothing needs a mouse or hover.
- [ ] **2. Focus order.** Focus moves in reading order and never gets stuck or jumps to hidden content.
- [ ] **3. Focus rings.** Every focused control has a clearly visible ring on both dark and light surfaces. Never remove an outline without a `focus-visible:` replacement.
- [ ] **4. Text contrast.** At least 4.5:1 for normal text and 3:1 for large text. On translucent (glass) panels, check against the lightest and darkest background that can show through.
- [ ] **5. Non-text contrast and colour.** Icons, borders and focus rings reach 3:1. Severity and status are shown with text or a shape, not colour alone.
- [ ] **6. Names and labels.** Every button, input and icon-only control has a name in DevTools → Elements → Accessibility. Check it in English, Hindi and Marathi if you added text.
- [ ] **7. Station combobox.** Arrow keys move through options, `Enter` selects, `Escape` closes, and the screen reader announces the highlighted station.
- [ ] **8. SVG map.** Interactive stations and segments work from the keyboard and have names. Decorative shapes are hidden from screen readers. The same disruption information is available as text.
- [ ] **9. Modal dialogs.** Focus moves into the dialog on open, stays inside it, `Escape` closes it, and focus returns to the control that opened it. The dialog has `role="dialog"`, `aria-modal="true"` and a label.
- [ ] **10. Updates, zoom and motion.** Changed results are announced once. The page works at 200% zoom and 360px width. Animations respect reduced-motion settings.

In your pull request, list the items you checked. Mark an item as not applicable instead of ticking it.
