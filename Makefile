.PHONY: setup ingest run

# First-time setup, wrapping the steps documented in README.md:
# run the data pipeline gate (generates data/processed if missing), create .env
# only if missing, start PostgreSQL, apply migrations and seed the demo accounts.
setup:
	@python3 data/setup.py
	@test -f .env || cp .env.example .env
	docker compose up -d db
	docker compose run --rm app pnpm db:migrate
	docker compose run --rm app pnpm db:seed

ingest:
	@echo "TODO: Implement the data pipeline"
	@exit 1

# Start the development stack (PostgreSQL + Next.js dev server).
# See README.md "Development with Docker" for first-time setup.
run:
	docker compose up
