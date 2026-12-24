# Security

A static site without a server, accounts or a database. Found a problem? Open an issue without the details of how to misuse it.

## What to protect

- **The promise on the privacy page:** the name and all texts stay in the browser. No analytics, no cookies, no requests that contain what the user typed.
- **Visitors:** the name, the URL parameters and saved `localStorage` data can contain anything. Check them when reading, and show them as text, never as HTML.
- **The deployment:** whatever reaches `main` is public within minutes. Keep the workflow permissions as small as they are.
- **Dependencies:** they run in the visitor's browser. Add one only when it is really needed.

## What is not a concern

- The user changing their own `localStorage` or URL. It affects only them.
- Somebody downloading or copying the code or a design. The project is public under the MIT license.
- Names in the URL. Links are meant to be shared.
