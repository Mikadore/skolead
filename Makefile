.PHONY: setup ingest run

setup:
	@echo "TODO: Implement project setup"
	@exit 1

ingest:
	@echo "TODO: Implement the data pipeline"
	@exit 1

# Start the development stack (PostgreSQL + Next.js dev server).
# See README.md "Development with Docker" for first-time setup.
run:
	docker compose up
