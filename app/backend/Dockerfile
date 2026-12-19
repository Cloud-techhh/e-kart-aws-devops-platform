FROM python:3.12-alpine@sha256:3ed2b2d6f92e4b4fce1ae0ea0e6759f05799626387ec288962e947565ab7d3dc
# Alpine 3.25 security fixes for CVE-2026-124747 and CVE-2026-119586.
RUN apk add --no-cache --upgrade 'busybox>=1.38.0-r12' 'busybox-binsh>=1.38.0-r12' \
    'ssl_client>=1.38.0-r12' 'sqlite-libs>=3.54.1-r1'
WORKDIR /srv
COPY requirements.txt constraints.txt .
RUN pip install --no-cache-dir --only-binary=:all: -c constraints.txt -r requirements.txt
COPY alembic.ini .
COPY alembic ./alembic
COPY app ./app
USER 10001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
