"""
Database initializer script: connects to PostgreSQL and creates ecommerce_db if not present.
"""
import psycopg2
from app.utils.config import settings

def init_postgres():
    print(f"Connecting to PostgreSQL server at {settings.DATABASE_HOSTNAME}:{settings.DATABASE_PORT}...")
    try:
        conn = psycopg2.connect(
            dbname="postgres",
            user=settings.DATABASE_USERNAME,
            password=settings.DATABASE_PASSWORD,
            host=settings.DATABASE_HOSTNAME,
            port=settings.DATABASE_PORT,
        )
        conn.autocommit = True
        cur = conn.cursor()
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (settings.DATABASE_NAME,))
        if not cur.fetchone():
            print(f"Creating database '{settings.DATABASE_NAME}'...")
            cur.execute(f'CREATE DATABASE "{settings.DATABASE_NAME}"')
            print(f"[SUCCESS] Database '{settings.DATABASE_NAME}' created successfully!")
        else:
            print(f"[INFO] Database '{settings.DATABASE_NAME}' already exists.")
        cur.close()
        conn.close()
    except Exception as e:
        print(f"[ERROR] connecting/creating DB: {e}")

if __name__ == "__main__":
    init_postgres()
