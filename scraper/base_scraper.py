"""
Base web scraper for extracting product prices from URLs.

Tries multiple strategies (meta tags, selectors, data attributes, regex)
to handle a variety of e‑commerce and product pages.
"""

import logging
import re
from typing import Tuple

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

# Realistic browser User-Agent to reduce blocking
DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}
REQUEST_TIMEOUT = 10

# Regex to find price-like patterns: optional $, digits, optional comma/dot, optional decimals
PRICE_PATTERN = re.compile(r"\$?\d+[,.]?\d*\.?\d{2}")


def clean_price(price_str: str) -> float | None:
    """
    Normalize a price string and convert to float.

    Strips currency symbols ($, €, £, etc.), commas, and whitespace.
    Handles both "1,234.56" and "1.234,56" style formats.
    Returns None if the result is not a valid positive number.
    """
    if not price_str or not isinstance(price_str, str):
        return None
    # Remove common currency symbols and whitespace
    cleaned = price_str.strip().replace("$", "").replace("€", "").replace("£", "").replace(",", "")
    cleaned = cleaned.strip()
    if not cleaned:
        return None
    try:
        value = float(cleaned)
        return value if value >= 0 else None
    except ValueError:
        return None


def _get_currency_from_meta(soup: BeautifulSoup) -> str | None:
    """Extract currency from Open Graph or product meta tags. Defaults to USD if not found."""
    # og:price:currency and product:price:currency
    for attr, name in [("property", "og:price:currency"), ("property", "product:price:currency")]:
        tag = soup.find("meta", attrs={attr: name})
        if tag and tag.get("content"):
            return tag["content"].strip().upper() or None
    return None


def _get_price_from_meta(soup: BeautifulSoup) -> float | None:
    """Try to get price from meta tags (og:price:amount, twitter:data1, product:price:amount)."""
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
    """Try common price CSS selectors (.price, .a-price-whole, .sale-price, #priceblock_ourprice)."""
    selectors = [".price", ".a-price-whole", ".sale-price", "#priceblock_ourprice"]
    for selector in selectors:
        el = soup.select_one(selector)
        if el and el.get_text(strip=True):
            price = clean_price(el.get_text(strip=True))
            if price is not None:
                return price
    return None


def _get_price_from_data_attribute(soup: BeautifulSoup) -> float | None:
    """Look for data-price attribute on any element."""
    for el in soup.find_all(attrs={"data-price": True}):
        raw = el.get("data-price")
        if raw:
            price = clean_price(str(raw))
            if price is not None:
                return price
    return None


def _get_price_from_regex(soup: BeautifulSoup) -> float | None:
    """Search for price-like patterns in likely elements (spans, divs, elements with 'price' in class/id)."""
    # Prefer elements that look price-related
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
    Fetch a URL and try to extract product price and currency.

    Tries, in order: meta tags (og:price:amount, twitter:data1, product:price:amount),
    common price selectors, data-price attribute, then regex on likely elements.
    Currency is taken from og:price:currency / product:price:currency, defaulting to USD.

    Returns (price, currency) or (None, None) on any error or if no price is found.
    """
    try:
        response = requests.get(
            url,
            headers=DEFAULT_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
        response.raise_for_status()
    except requests.RequestException as e:
        logger.warning("Request failed for %s: %s", url, e)
        return (None, None)

    try:
        soup = BeautifulSoup(response.text, "html.parser")
    except Exception as e:
        logger.warning("HTML parsing failed for %s: %s", url, e)
        return (None, None)

    # Try price extraction strategies in order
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
