# Design

The source of truth is `:root` in `src/styles/app.css`. This page says how to use it.

## Look

Ink and violet interface on a light background, with orange only for highlights. The bricks are the colourful part, so the interface around them stays calm.

- Headings and buttons: Fredoka. Everything else: Nunito. Both are self-hosted.
- Cards: white surface, `--radius`, `--shadow`. Use the existing variables, not new colours.
- Brick colours belong to bricks. Do not use them for buttons or messages.

## Behaviour

- The preview is the main thing on the page and reacts right away.
- Works from 360 px width without sideways scrolling.
- Everything can be reached with the keyboard and shows a visible focus.
- Motion respects `prefers-reduced-motion`.
- Heavy parts (3D view, PDF, booklet editor) load only when needed.
