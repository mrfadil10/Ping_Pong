.PHONY: all up down logs wipe fclean prod test

all:
	docker compose up --build

up:
	docker compose up -d --build

prod:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

test:
	docker compose exec registration python manage.py test pages --noinput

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
