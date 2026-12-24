# Security

A static site without a server, accounts or a database. Found a problem? Open an issue without the details of how to misuse it.

## What to protect

- **The promise on the privacy page:** the app never sends the name or the texts anywhere. No analytics, no cookies, no requests made by the app with what the user typed. One exception exists: the name is part of the page address, so the host (GitHub Pages) receives it when such an address is opened or reloaded. Do not put anything else the user typed into the address.
- **Visitors:** the name, the URL parameters and saved `localStorage` data can contain anything. Check them when reading, and show them as text, never as HTML.
- **The deployment:** whatever reaches `main` is public within minutes. Keep the workflow permissions as small as they are.
- **Dependencies:** they run in the visitor's browser. Add one only when it is really needed.

## What is not a concern

- The user changing their own `localStorage` or URL. It affects only them.
- Somebody downloading or copying the code or a design. The project is public under the MIT license.
- The name and the settings being visible in a shared link. That is what the link is for.
