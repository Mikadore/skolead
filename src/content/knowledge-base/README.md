# Knowledge base seed content

`pnpm db:seed` loads this folder into the `knowledge-topics`, `articles` and
`media` collections (`src/features/knowledge-base/seed.ts`). All content is
synthetic demo material: Škoda-internal tools, URLs, limits and processes are
placeholders, not real company information.

```text
<topic-slug>/topic.json          topic + ordered article metadata
<topic-slug>/<slug>.en.md        article body (required)
<topic-slug>/<slug>.cs.md        Czech body (optional; the English text is copied if missing)
media/<file>                     images and videos used by the articles
```

- In Markdown, reference images as `![alt text](media/file.webp)`. The seed
  uploads the file and rewrites the link to `/content/<file>`.
- Link to other articles with `/knowledge-base/<slug>`.
- `video` in `topic.json` names an mp4/webm file in `media/`.
- `keywords` and `questions` feed knowledge base search and serve as the
  index for the AI assistant.
- The topic with slug `tools` has its own overview page at
  `/knowledge-base/tools`; its articles use `"contentType": "tool"` and a
  `tool` block with the launch URL and access instructions.

The seed creates missing topics and articles (matched by slug), and backfills new metadata on existing seeded records without overwriting edited article bodies. After
editing these files, run `pnpm db:seed --refresh-knowledge-base` to overwrite
the seeded records (admin edits to them are lost).
Media are matched by file name and never re-uploaded: give a changed image a
new file name (or delete the old upload in `/admin` first).
