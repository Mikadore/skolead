# ŠkoLead jury presentation

Eight slides, about four minutes, English. Built with reveal.js 6.0.2. It is separate from
the app: no database, login, API keys or running app.

## Setup and run

Needs Node.js 22 or newer and pnpm 10. Install once while online:

```sh
cd presentation
pnpm install --frozen-lockfile
```

Then, also offline:

```sh
pnpm start              # http://localhost:8000
node serve.mjs 8080     # another port
```

Do not open `index.html` with `file://`; speaker view needs the local server.

## Presenting

| Key             | Action                         |
| --------------- | ------------------------------ |
| Arrows or Space | Next or previous slide         |
| `F`             | Fullscreen (`Esc` leaves it)   |
| `S`             | Speaker view with notes, timer |
| `Esc` or `O`    | Slide overview                 |
| `B` or `.`      | Black screen                   |

Speaker view opens in a pop-up window: allow pop-ups for `localhost`. Keep it on the laptop
screen and the deck window on the projector, then press `F` in the deck window.

## Export a PDF

1. Open http://localhost:8000/?print-pdf in Chrome or Chromium.
2. Print (`Ctrl+P` / `Cmd+P`), destination **Save as PDF**.
3. Set margins to **None** and turn on **Background graphics**.

The result has 8 pages, without speaker notes.

## Editing

- Slide copy: `index.html`, one `<section>` per slide.
- Speaker notes: the `<aside class="notes">` inside each section.
- Look: `styles.css`. Reveal settings: `deck.js`.
- Logos in `assets/` are copies of `public/brand/`.

For a Czech version, copy `index.html` to `index.cs.html`, set `lang="cs"`, translate, and open
`/index.cs.html`. Check text fit afterwards; Czech is often longer.

## Recheck before presenting

Written against `main` at commit `9083be1` (4 December 2026).

- **Lesson progress** is kept in the browser only. If it is now stored on the server, update
  slides 3, 4 and 7.
- **Timeline, real-world actions, Reflect step, personalization, analytics** are presented as
  not built. The streak and the tasks on the lesson result screen are placeholders.
- **Other branches:** `feat/home-dashboard` and `feat/holiday-shared-journey` were not merged
  and are not reflected. If merged, revisit slides 3, 4 and 7.
- **AI assistant** needs a configured provider. It searches the knowledge base only, lists
  consulted articles (not proof that each one supports the answer) and can be wrong.
- **AI data flow (likely question):** chat messages and retrieved excerpts go to the configured
  external AI provider. The deck makes no security or compliance claim.
- **Content** is synthetic. Do not present it as Škoda policy.
- **Editing:** lessons and articles are edited by administrators in `/admin`.
- **Mobile:** responsive web app, installable over HTTPS. It is not a native or offline app.
- **Metrics** on slide 8 are proposals. There are no pilot results.

reveal.js is MIT licensed: see `third-party/reveal.js-LICENSE`.
