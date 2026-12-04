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

## Q&A notes

**What works today, and what is planned?** Today: interactive lessons with recap and XP,
resume in the same browser, a knowledge base with sample content, an AI assistant with source
links, content editing, sign-in, Czech and English. Planned: 90-day timeline and real actions,
cross-device progress, role-based plans, AI-generated plans and lesson drafts, team notes,
analytics, streaks and integrations.

**Where is progress stored?** In the browser's local storage, per user and lesson: current step
and answers. It is not synced or stored on the server, and editing a lesson resets it.

**How does the AI use and cite sources?** It retrieves relevant knowledge base articles and
shows links to those consulted. That does not prove every claim is supported by them. With no
source, the answer is labelled general knowledge. It does not get lesson progress, team data or
private notes, and cannot access other company systems. With an external model provider, chat
messages and retrieved excerpts can be sent to it; handling depends on the provider and its
terms. We claim no security or compliance certification.

**Who maintains the content?** Administrators, in `/admin`. People write and translate it.
There is no AI lesson generation or automatic conversion of dropped-in files.

**What would we measure in a pilot?** Completion rate, time to completion and leader feedback.
These are goals; we have no results yet.

## Recheck before presenting

Checked against `origin/main` at commit `3ade269` (4 December 2026).

- **Holiday journey:** its browser-local store is merged, but no screen uses it, so finishing a
  lesson does not update home. The home dashboard (`989af66`, branch
  `feat/holiday-shared-journey`) was not merged. If it is, revisit slides 3, 4 and 7.
- **Lesson progress** is browser-local. If it moves to the server, update slides 4 and 7.
- **Streak and result-screen tasks** are placeholders.
- **AI assistant** needs a configured provider.
- **Content** is synthetic. Do not present it as Škoda policy.
- **Mobile:** responsive web app, installable over HTTPS. Not a native or offline app.
- **Reference pitch:** its PDF and the Reggie mascot were not available, so neither is used.

reveal.js is MIT licensed: see `third-party/reveal.js-LICENSE`.
