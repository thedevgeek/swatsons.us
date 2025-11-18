## Purpose
Short, actionable guidance for AI coding agents working on this static-site repository (plain HTML/CSS/JS). Focus on concrete, discoverable patterns below.

## Big picture (what this repo is)
- A small static website composed of standalone HTML pages in the repository root and a few subfolders (`videos/`, `games/`, `audio/`, `css/`, `scripts/`, `images/`).
- No build system, no server-side code. Pages are plain HTML with inline <style> and inline <script> blocks and CDN-hosted libraries.

## Major components & examples
- Home: `index.html` — uses jQuery and embeds widgets (bandlab, weatherwidget). Navigation is plain anchor links.
- Food tracker: `FoodTracker.html` — client-side single-file app. Key patterns: class-based JS (`class FoodTracker`), in-memory `this.entries` array, UI update methods `renderEntries()` and `updateStats()`.
  - Note: `saveEntries()` and `loadEntries()` currently use in-memory console stubs (comments mention `localStorage`), so persistence is intentionally absent.
- Video gallery: `videos/video.html` — file input uploads, uses `URL.createObjectURL(file)` and stores metadata in an in-memory `videos` array. Uses AOS animations; remember to call `AOS.refresh()` after DOM changes.

## Project-specific conventions and gotchas
- Prefer minimal, non-invasive edits: pages are independent — avoid moving inline scripts/styles to global files unless updating all pages consistently.
- Many pages rely on CDN-hosted libs (Bootstrap, Font Awesome, AOS, jQuery). If you change a dependency, update all pages that reference it.
- Persistence patterns differ between pages:
  - `FoodTracker.html`: intended localStorage usage (see `saveEntries()` / `loadEntries()` comments). If implementing persistence, use a JSON key like `swatsons.foodtracker.entries`.
  - `videos/video.html`: DO NOT persist `URL.createObjectURL()` strings to localStorage (they're ephemeral). Use IndexedDB or store file metadata and ask the user where/how to persist blobs.
- Button/link paths are relative. Example: back button in `videos/video.html` uses `../index.html` — keep relative logic when moving files.

## Integration points & external dependencies
- External CDNs used across pages: jQuery, Bootstrap CSS/JS, Bootstrap Icons, Font Awesome, AOS, weatherwidget.io, BandLab embed. Changes to offline behavior require bundling these assets locally.
- No external APIs or server endpoints are present in the repo. Any feature that requires a backend (uploading files to a server, long-term video storage) must be flagged and scoped separately.

## Typical dev workflows (how to run & debug locally)
- No build step. Open files in a browser via `file://` for simple checks, but some browser features (CORS, service workers) need an HTTP server. Recommended quick server in PowerShell:

```powershell
# using Python (if installed)
python -m http.server 8000

# OR using npm http-server (if node available)
npx http-server -p 8000
```

- Debugging: use browser DevTools console. Look for runtime errors in inline scripts (e.g., missing element IDs referenced by JS). Search for `console.log` and `AOS.refresh()` usage patterns.

## Editing rules for AI agents (do this, not that)
- Do: Preserve the existing UI and inline CSS unless a cross-page refactor is explicitly requested.
- Do: When adding DOM nodes dynamically (e.g., in `renderEntries()` or `updateVideoGrid()`), call `AOS.refresh()` if AOS is present.
- Do: For `FoodTracker.html` persistence changes, update `saveEntries()`/`loadEntries()` only — keep method names and public behavior (`addEntry()`, `deleteEntry()`, `renderEntries()`) unchanged unless you update all callers.
- Don't: Store Blob URLs (from `URL.createObjectURL`) into localStorage. Instead, store metadata and use IndexedDB for blobs.
- Don't: Replace CDN links with local files silently; add a short note in the PR explaining why and where the local assets live.

## Small examples & snippets from this repo (use these as patterns)
- FoodTracker: updateStats and rendering flow
  - `FoodTracker.html`: `addEntry()` -> `this.entries.unshift(entry)` -> `this.saveEntries()` -> `this.updateStats()` -> `this.renderEntries()`
- Videos: add files -> create object URL -> push to array -> `updateVideoGrid()` -> `AOS.refresh()`
  - `videos/video.html`: `video.url = URL.createObjectURL(file)` and `AOS.refresh()` after grid update.

## Where to make larger changes
- Site-wide refactors (move CSS/JS to `css/` or `scripts/`) should be done in a single PR with examples of before/after and tested locally with the HTTP server recommended above.

## When you can't find something
- Search for IDs or class names referenced in scripts (e.g., `#entriesContainer`, `#videoGrid`). If a referenced element is missing, prefer returning a clear runtime error message or guard checks rather than silently failing.

## Final note
If a change requires a backend, persistent storage, or third-party credentials, flag the PR and include an implementation proposal (storage options, migration of existing in-memory data, and security considerations).

---
If any section is unclear or you want me to expand rules/examples for a particular page (e.g., turn the FoodTracker into a persistent SPA), tell me which page and I'll iterate.
