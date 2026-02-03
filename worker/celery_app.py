"""
Celery application for wishlist background tasks.

Uses Redis as broker and result backend. Beat schedule runs check_all_products every 6 hours.
"""

import os

from celery import Celery
from celery.schedules import crontab
from dotenv import load_dotenv

load_dotenv()

REDIS_URL: str = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "wishlist_worker",
    broker=REDIS_URL,
    result_backend=REDIS_URL,
    include=["worker.tasks"],
)

celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    beat_schedule={
        "check-all-products-every-6h": {
            "task": "worker.tasks.check_all_products",
            "schedule": crontab(hour="*/6"),
        },
    },
)
