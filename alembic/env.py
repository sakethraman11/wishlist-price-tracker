"""
Alembic environment configuration.

This module is run when Alembic executes migrations (e.g. upgrade, downgrade,
revision --autogenerate). It configures how Alembic connects to the database
and which schema (target_metadata) to use for autogenerate and migrations.

How the migration process works:
- Offline mode: `alembic upgrade head --sql` generates SQL scripts without
  connecting; the URL comes from our database config (env).
- Online mode: `alembic upgrade head` connects using our engine and runs
  migrations in a transaction.
"""
from logging.config import fileConfig
from pathlib import Path
import sys

from dotenv import load_dotenv
from alembic import context

# Add project root to sys.path so we can import database and models.
# (env.py runs with alembic/ as context; project root is parent of alembic.)
_project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(_project_root))

# Load .env from project root so DATABASE_URL is available (used by database.py).
load_dotenv(_project_root / ".env")

# Import our database configuration and Base.
# We use the same engine/URL as the app so migrations run against the same DB.
from database import Base, DATABASE_URL, engine

# Import all models so they are registered with Base.metadata.
# Autogenerate compares the DB to Base.metadata; if models aren't imported,
# their tables won't be in metadata and Alembic would try to drop them.
from models import Base, Notification, PriceHistory, Product, User  # noqa: F401

# Alembic Config object (values from alembic.ini).
config = context.config

# Setup Python logging from [loggers], [handlers] in alembic.ini.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# target_metadata: the schema Alembic uses for autogenerate and migrations.
# It tells Alembic what tables/columns we want. Autogenerate diffs the
# current DB against this and generates upgrade/downgrade code.
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.
    Generates SQL script only; no live DB connection required.
    URL is taken from our database config (env), not alembic.ini.
    """
    url = DATABASE_URL
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode.
    Uses our database engine from database.py; runs migrations in a transaction.
    """
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
