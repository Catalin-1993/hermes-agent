# Streaming Hub

One catalog of films, series and live TV inside Brain, merged from several sources:

- **Internet Archive** films and a few official YouTube titles play inside the page.
- **Jellyfin**: the films and series on your own server play there too, with their subtitles.
- **TVmaze** supplies series; a TMDB key adds current titles and where each one is available in your country.
- **TV Channels**: publicly available live streams by country, from the community-kept iptv-org list.
- **Your sources**: a YouTube channel or playlist, an Internet Archive collection, or an RSS/Atom video feed.

Subscription services cannot be signed in to or played here; they open in their own app. The **Enhance** button
sharpens small pictures on the graphics card (AMD FSR 1.0).

The agent works the page through five tools: search, recommend, play, status and library.

Install from this repo: `hermes plugins install catalin-1993/hermes-agent/brain-plugins/streaming-hub`.

Keys and the server's address are typed in the page's Setup and kept on your computer, never in this folder.
How the page is built: [desktop/README.md](desktop/README.md). Tests: `pytest tests` with Hermes on the path.

MIT; hls.js is Apache-2.0 (`desktop/vendor/hls.js-LICENSE`).
