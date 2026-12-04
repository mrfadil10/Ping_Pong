.PHONY: all up down logs wipe

all:
	docker compose up --build

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

wipe:
	docker compose down -v --rmi local --remove-orphans
