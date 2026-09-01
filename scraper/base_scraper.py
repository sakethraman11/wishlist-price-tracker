"""
Playwright-based scraper for extracting product prices from URLs.

Uses a real headless browser so JS-rendered prices are visible.
Tries multiple strategies in order: meta tags, CSS selectors,
data-price attributes, then regex on likely elements.
"""

import logging
import re
from typing import Tuple

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

logger = logging.getLogger(__name__)

PAGE_TIMEOUT = 20_000  # ms

PRICE_PATTERN = re.compile(r"\$?\d+[,.]?\d*\.?\d{2}")


def clean_price(price_str: str) -> float | None:
    """
    Normalize a price string and convert to float.

    Strips currency symbols, commas, and whitespace.
    Returns None if the result is not a valid positive number.
    """
    if not price_str or not isinstance(price_str, str):
        return None
    cleaned = (
        price_str.strip()
        .replace("$", "").replace("€", "").replace("£", "")
        .replace(",", "").strip()
    )
    if not cleaned:
        return None
    try:
        value = float(cleaned)
        return value if value >= 0 else None
    except ValueError:
        return None


def _get_currency_from_meta(soup: BeautifulSoup) -> str | None:
    for attr, name in [
        ("property", "og:price:currency"),
        ("property", "product:price:currency"),
    ]:
        tag = soup.find("meta", attrs={attr: name})
        if tag and tag.get("content"):
            return tag["content"].strip().upper() or None
    return None


def _get_price_from_meta(soup: BeautifulSoup) -> float | None:
    for attr, name in [
        ("property", "og:price:amount"),
        ("name", "twitter:data1"),
        ("property", "product:price:amount"),
    ]:
        tag = soup.find("meta", attrs={attr: name})
        if tag and tag.get("content"):
            price = clean_price(tag["content"])
            if price is not None:
                return price
    return None


def _get_price_from_selectors(soup: BeautifulSoup) -> float | None:
    selectors = [
        ".a-price-whole",
        ".a-offscreen",
        "[data-automation='buybox-price']",
        ".price",
        ".sale-price",
        ".product-price",
        "#priceblock_ourprice",
        "#priceblock_dealprice",
        ".priceToPay",
    ]
    for selector in selectors:
        el = soup.select_one(selector)
        if el and el.get_text(strip=True):
            price = clean_price(el.get_text(strip=True))
            if price is not None:
                return price
    return None


def _get_price_from_data_attribute(soup: BeautifulSoup) -> float | None:
    for el in soup.find_all(attrs={"data-price": True}):
        raw = el.get("data-price")
        if raw:
            price = clean_price(str(raw))
            if price is not None:
                return price
    return None


def _get_price_from_regex(soup: BeautifulSoup) -> float | None:
    candidates = soup.find_all(["span", "div"], class_=re.compile(r"price|amount|cost", re.I))
    candidates += soup.find_all(["span", "div"], id=re.compile(r"price|amount|cost", re.I))
    if not candidates:
        candidates = soup.find_all(["span", "div"], limit=50)
    for el in candidates:
        text = el.get_text(strip=True)
        if not text or len(text) > 20:
            continue
        match = PRICE_PATTERN.search(text)
        if match:
            price = clean_price(match.group(0))
            if price is not None:
                return price
    return None


def scrape_price(url: str) -> Tuple[float | None, str | None]:
    """
    Launch a headless browser, load the URL, wait for the page to settle,
    then extract price and currency using the same 4-strategy chain.

    Returns (price, currency) or (None, None) on any error.
    """
    try:
        with sync_playwright() as p:
            # --disable-dev-shm-usage avoids Chromium crashing on Docker's default
            # 64MB /dev/shm; --no-sandbox is required running as root in a container.
            browser = p.chromium.launch(
                headless=True,
                args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"],
            )
            context = browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                viewport={"width": 1280, "height": 800},
            )
            page = context.new_page()

            try:
                page.goto(url, wait_until="networkidle", timeout=PAGE_TIMEOUT)
            except PlaywrightTimeout:
                # Partial load is fine — grab whatever rendered
                logger.warning("Page load timed out for %s, scraping partial content", url)

            html = page.content()
            browser.close()
    except Exception as e:
        logger.warning("Playwright failed for %s: %s", url, e)
        return (None, None)

    try:
        soup = BeautifulSoup(html, "html.parser")
    except Exception as e:
        logger.warning("HTML parsing failed for %s: %s", url, e)
        return (None, None)

    price = (
        _get_price_from_meta(soup)
        or _get_price_from_selectors(soup)
        or _get_price_from_data_attribute(soup)
        or _get_price_from_regex(soup)
    )

    if price is None:
        logger.debug("No price found for %s", url)
        return (None, None)

    currency = _get_currency_from_meta(soup) or "USD"
    return (price, currency)
