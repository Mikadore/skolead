# Seeded lessons

One JSON file per lesson, loaded by `pnpm db:seed`. All content is synthetic.

- Every learner-facing text is `{ "en": "…", "cs": "…" }`; both are required.
- `steps` mirror the step types in `/admin`. The format is validated against
  `lessonFileSchema` in `src/schemas/lesson.ts`.
- Video steps name files in `media/`. They are set for English; add a Czech video
  in `/admin` if there is one.

Existing lessons (matched by `slug`) are left alone. Run
`pnpm db:seed --refresh-lessons` to overwrite them from these files.
