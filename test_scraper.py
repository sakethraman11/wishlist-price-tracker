"""Quick test script for scrape_price against a few URLs."""

from scraper.base_scraper import scrape_price

TEST_URLS = [
    "https://www.amazon.com/dp/B08N5WRWNW",  # Sony headphones (may be blocked)
    "https://www.example.com",  # No price on page
]


def main() -> None:
    for url in TEST_URLS:
        print(f"URL: {url}")
        price, currency = scrape_price(url)
        if price is not None and currency is not None:
            print(f"  Price: {price} {currency}")
        else:
            print("  Price: (not found)")
        print()


if __name__ == "__main__":
    main()
