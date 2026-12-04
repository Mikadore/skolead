# Seed content sources

This bilingual demo pack condenses material in `data/processed/topics/`:

- **People and team leadership:** `new-hire.md`, `team-manual-workshop.md`, and
  `problem-and-conflict-resolution.md`.
- **Planning and team operations:** `vacation.md`, `company-wide-holiday.md`, and
  `summer-team-workshop.md`.
- **Growth and culture:** `company-culture-and-brand.md`, `requirement-profile.md`, and
  `management-development.md`.

The welcome article also links to the Acas induction checklist; the conflict article
links to Acas guidance on problems raised by workers; the leave article links to the
Czech State Labour Inspection Office; and the progress check-in article links to CIPD
performance management guidance. The seed stores these URLs as the articles' related
links. Internal work practices and employment rules can change, so the articles direct
readers to current company or official guidance where appropriate.

The **Tools** topic contains an overview and placeholder examples for Outlook, Teams,
SharePoint, OneDrive, and Planner. They are inspired by Microsoft 365 and link to
public product help; they do not claim to describe Škoda's internal access routes or
policies. Several leadership articles embed optimized illustrations from
`data/processed/assets/infographics/` in `public/knowledge-base/`.

`pnpm db:seed` reads the bilingual Markdown files listed in `manifest.json` and
upserts the topics and articles. The seed includes localized keyword metadata used by
the knowledge lookup in `/api/chat`.
