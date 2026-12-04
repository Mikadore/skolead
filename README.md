# ŠkoLead

ŠkoLead is a bilingual (Czech/English) prototype for onboarding new leaders. It
combines short interactive lessons with a searchable knowledge base and an AI
assistant that can reference knowledge-base articles.

## Prerequisites

- Docker with Docker Compose, Git, Make, and Python 3.11 or newer.
- The hackathon input files from Slack, saved unchanged in `data/raw/`.
- For `make setup` on a fresh checkout: an installed and configured OpenCode CLI
  with access to a model, FFmpeg/ffprobe, ImageMagick 7 (`magick` and
  `compare`), and Poppler (`pdfimages`). The Python packages are installed below.
- Internet access for Docker images, dependencies and the configured AI provider.

The data pipeline invokes an AI agent and may take several minutes; model access
and the generated output are required for `make setup`. See
[data/pipelines/README.md](data/pipelines/README.md) for its tools and limitations.

## Setup and run

From a fresh clone:

1. Download **all** provided files from Slack into `data/raw/`, keeping their
   original names and contents.
2. Copy the environment template and review it:

   ```sh
   cp .env.example .env
   ```

   The defaults are for local development. For a shared installation, replace
   `PAYLOAD_SECRET` (for example with `openssl rand -hex 32`) and demo
   credentials. To use the assistant, add at least one of `GEMINI_API_KEY`,
   `GROQ_API_KEY` or `OPENROUTER_API_KEY`. The app can run without an AI key.
   Configure OpenCode separately for the data pipeline; the app's AI settings
   do not necessarily configure the OpenCode CLI.

3. Install the data pipeline's Python dependencies and start the application:

   ```sh
   python3 -m venv .venv
   . .venv/bin/activate
   python -m pip install -r data/pipelines/requirements.txt
   make setup
   make run
   ```

`make setup` checks the processed files and runs the OpenCode pipeline if any
are missing, then starts PostgreSQL, runs migrations and seeds demo content and
accounts. `make run` starts the app and database. To stop the containers, press
Ctrl+C and run `docker compose down`; database data remains in its volume.

### Quick start using the committed demo content

If you want to run the app without regenerating the source-material pipeline,
after copying `.env.example` to `.env` you can use the committed lesson and
knowledge-base seed content directly:

```sh
docker compose up -d db
docker compose run --rm app pnpm db:migrate
docker compose run --rm app pnpm db:seed
docker compose up -d app
```

This does not generate `data/processed/`. Use the full setup above to reproduce
the processing pipeline.

## App and test accounts

- Learner app: [http://localhost:3000](http://localhost:3000)
- Lesson selection: [http://localhost:3000/learn](http://localhost:3000/learn)
- Content administration: [http://localhost:3000/admin](http://localhost:3000/admin)

| Account            | Email               | Password        |
| ------------------ | ------------------- | --------------- |
| Demo user          | `user@example.com`  | `DemoUser123!`  |
| Demo administrator | `admin@example.com` | `DemoAdmin123!` |

These are local development defaults from `.env.example`. The seed creates
missing accounts but does not reset existing passwords; changing the environment
later does not change an existing account's password.

From **Learn**, select a lesson and complete its questions and recap. Browse
the knowledge base or ask the assistant a question about it. Editors can manage
lessons, articles and media in the admin interface. The UI can be switched
between Czech and English.

## Known limitations

- Lesson step progress is saved in the current browser, not synchronized across
  devices. The company holiday lesson and follow-up also use browser-local state;
  a full timeline and streak tracking are not implemented.
- AI chat requires a configured, working provider. Knowledge retrieval uses
  keyword-based search; answers are not guaranteed and conversations are not saved.
- Team data, tool links and some content are illustrative; approval thresholds and
  internal processes are not authoritative Škoda instructions.
- The full data pipeline requires OpenCode and a working model. Regeneration is
  agent-driven, so its outputs are not deterministic.

## Testing

`pnpm check` runs lint, formatting and type checks. API and browser tests use
a separate ephemeral stack. See the [development reference](docs/development.md#testing)
for commands and prerequisites.

## Further documentation

- [Development, testing, production and AI configuration](docs/development.md)
- [Data-processing pipeline](data/pipelines/README.md)
- [Lesson seed content](src/content/lessons/README.md)
- [Project and contribution instructions](AGENTS.md)

## Team

Tare’s Bros: Hai Nam Dinh, Borna Bošnjak, Emil Meissner, Peter Čellár and
Tatiana Rebrošová.
