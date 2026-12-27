# Drawing diary pictures

- `camera.svg` is the picture on `diary.html` and on the home page tile.
- `icon-192.png` and `icon-512.png` are the home screen icon of `draw.html`.
- `<id>/drawing.png` (1080 px wide) and `<id>/drawing_thumb.png` (480 px wide) are
  written by the Post button for the entry with that `id` in `projects/diary.json`.

An entry has `id`, `date`, `kind` (`look`, `thought` or `found`), `text`, `place`
and `drawing`. `text` stays in the language Yunyi wrote it in. `text`, `place` and
`drawing` may be null.
