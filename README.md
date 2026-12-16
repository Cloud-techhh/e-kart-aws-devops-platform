# CloudCart local development

The [e-kart](https://github.com/prabhu-sagar/e-kart) checkout in `app/` starts from commit `fd0ef9b` and has its own Git history. The local stack uses `app/compose.yaml`. It does not require the infrastructure in `terraform/` or the test manifests in `kubernetes/`.

| Service | Stack | Local access | Build file |
| --- | --- | --- | --- |
| Frontend | React 18, Vite, Axios, nginx | [Storefront](http://127.0.0.1:5173) on 5173, container port 80 | `app/frontend/Dockerfile` |
| Backend | FastAPI, Uvicorn, SQLAlchemy, Alembic | [API docs](http://127.0.0.1:8000/docs) on 8000 | `app/backend/Dockerfile` |
| Database | PostgreSQL 16 | `db:5432` inside Compose, database `ecommerce_db` | `postgres:16-alpine` |

## Start locally

Start Docker first. On this Mac, use `colima start` if the VM is stopped. From the project root run

```sh
cd app
if [ ! -f .env ]; then
  (umask 077; printf 'DATABASE_PASSWORD=%s\nSECRET_KEY=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env)
fi
docker compose up --build -d --wait
docker compose ps
```

Alembic runs before the API starts. On a fresh local database, load the upstream demo catalog once with `docker compose exec backend python -m app.seed`. This creates demo accounts with known passwords. Keep them local.

## Configuration and checks

- Keep `DATABASE_PASSWORD` and the JWT signing key `SECRET_KEY` in the ignored `app/.env`. Preserve the password while reusing the database volume.
- Compose sets `DATABASE_HOSTNAME=db`, `DATABASE_PORT=5432`, `DATABASE_USERNAME=postgres` and `DATABASE_NAME=ecommerce_db`. The database container receives matching `POSTGRES_USER`, `POSTGRES_DB` and `POSTGRES_PASSWORD`.
- The API uses `ALGORITHM=HS256`, `ACCESS_TOKEN_EXPIRE_MINUTES=30` and `CORS_ORIGINS=http://localhost:5173`.
- The frontend build uses `VITE_API_URL=/api`. nginx forwards that path to `backend:8000`. For standalone Vite development the upstream example uses `http://localhost:8000/api`.
- [GET /health](http://127.0.0.1:8000/health) returns `{"status":"ok"}` for API liveness. [Products through nginx](http://127.0.0.1:5173/api/products/) also exercises the database. Open the [catalog](http://127.0.0.1:5173/products) to check rendering.

Run `docker compose down` from `app/` to stop the stack and retain the PostgreSQL volume.

## Local validation

All three Compose containers started. A headless Brave session opened the React storefront and rendered a product on the catalog page. Browser requests through nginx registered a test customer, logged in and retrieved the authenticated profile. PostgreSQL and the products API both returned 14 seeded products. The health response matched the JSON above.

The local changes select the installed psycopg2 driver explicitly in `backend/app/database.py` because the resolved SQLAlchemy version otherwise tried to import psycopg. The new health route preserves the original root handler. No AWS deployment is required for these checks.

## Backend image for EKS

Verified linux/amd64 image pushed on 2026-12-17 at 00:03:27 IST.

- Image URI `120300898087.dkr.ecr.ap-south-1.amazonaws.com/cloudcart-backend:v1`
- Digest `sha256:41685c867c27c63e6d7bbf01e4931b6c9d05829f59e9a18597f85e388bfd8c80`

Treat v1 as a release tag. Use the digest to pin the exact build because this repository permits tag updates.
