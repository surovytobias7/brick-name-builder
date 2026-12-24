---
name: verify
description: Check a change to Brick Name Builder by running the real site and trying to break it. Use before committing or shipping any change to what the site does or how it looks, but not for docs or tests alone.
---

# Verify Brick Name Builder

1. Run `npm test`, then `npm run build`. Stop and report if either fails.
2. Start the built site with `npm run preview -- --port 4180 --strictPort` in the background. If the port is taken, use another one, so that you do not test somebody else's server.
3. Open it in a real browser with the browser tool you have (T3 preview, or Playwright with the installed Chrome or Edge). Check the browser console for errors on every page you open.
4. Walk through what the change touches, and always this path:
   - `/?name=LIAM`: the preview shows LIAM and the piece list is not empty;
   - 3D is the default: the letters appear. Switch to 2D and back, and both show the name;
   - download the PDF: its parts list matches the page. The baseplate is in the list but not in the total.
5. Try to break it:
   - an empty name, one letter, 20 letters (`/?name=WWWWWWWWWWWWWWWWWWWW`), a name with a space, letters with accents;
   - nonsense in the URL: `/?name=%3Cimg%20src%3Dx%3E&plate=9999x1&size=zz&palette=nope`;
   - switch quickly between 2D and 3D, reload in the middle;
   - 360 px width: nothing scrolls sideways;
   - the same screen in `/es.html` and `/sk.html`.
6. For a change to letters, layout or designs, also run `npm run check:names`.
7. Stop the server. Say what you ran, what you saw and what you did not check. Add a screenshot when the look changed. If it did not build or start, give the error.
