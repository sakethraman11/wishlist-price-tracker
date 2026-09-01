#!/bin/sh
# Picks which process to run based on SERVICE_ROLE, so one image serves
# all three Dealio backend services (api / worker / beat).
set -e

case "$SERVICE_ROLE" in
  api)
    exec uvicorn main:app --host 0.0.0.0 --port "${PORT:-8000}"
    ;;
  worker)
    exec celery -A worker.celery_app worker --loglevel=info --concurrency=2
    ;;
  beat)
    exec celery -A worker.celery_app beat --loglevel=info
    ;;
  *)
    echo "SERVICE_ROLE must be one of: api, worker, beat (got: '$SERVICE_ROLE')" >&2
    exit 1
    ;;
esac
