# Holiday 2026 changes (to undo after New Year's)

Asked for by Dr. Farooqi on 2026-12-16.

1. Holiday hours banner: the "Holiday hours" block at the end of `theme.js`. It hides itself
   after Jan 1, 2027, but delete the block (and the "Holiday hours" table in `hours.html`
   and the holiday line in `llms.txt`) when cleaning up.
2. Festive styling: the `html.holiday ...` rules inside that same block (red banner,
   string of lights under the menu bar, red accent words, light snowfall in the top section).
3. Santa hat photo: `index.html` shows `/images/dr-farooqi-holiday.webp`. The original photo
   is unchanged at `/images/dr-farooqi.webp`; point the hero `<img>` back to it and restore
   the alt text ("... smiling in a white coat").
