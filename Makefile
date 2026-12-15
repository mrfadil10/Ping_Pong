.PHONY: all up down logs wipe fclean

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

fclean:
	docker compose down --remove-orphans
	docker compose run --rm --no-deps --entrypoint sh pg_registration -c "find /var/lib/postgresql/data -mindepth 1 -delete"
	rm -rf ./logs/nodes
	docker compose down -v --rmi local --remove-orphans
