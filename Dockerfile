FROM python:3.11-slim

WORKDIR /app

# System deps required by Playwright's Chromium
RUN apt-get update && apt-get install -y \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
    libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 \
    libxfixes3 libxrandr2 libgbm1 libasound2 \
    --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

RUN pip install poetry && \
    poetry config virtualenvs.create false

COPY pyproject.toml poetry.lock ./
RUN poetry install --no-root --no-interaction --no-ansi

# Install Playwright's Chromium browser
RUN playwright install chromium

COPY . .

# Default entrypoint used when no explicit command is given (e.g. on Railway,
# where each service sets SERVICE_ROLE instead of a custom start command).
# docker-compose.yml overrides this per service with an explicit `command:`.
RUN chmod +x docker-entrypoint.sh
CMD ["./docker-entrypoint.sh"]
