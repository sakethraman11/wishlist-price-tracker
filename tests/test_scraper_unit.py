"""Unit tests for scraper.base_scraper.clean_price."""

import pytest

from scraper.base_scraper import clean_price


class TestCleanPrice:
    @pytest.mark.parametrize(
        "raw,expected",
        [
            ("19.99", 19.99),
            ("$19.99", 19.99),
            ("€19.99", 19.99),
            ("£19.99", 19.99),
            ("1,234.56", 1234.56),
            ("$1,234.56", 1234.56),
            ("0", 0.0),
            ("0.00", 0.0),
            ("  19.99  ", 19.99),
        ],
    )
    def test_valid_prices(self, raw: str, expected: float):
        assert clean_price(raw) == expected

    @pytest.mark.parametrize(
        "raw",
        ["", "   ", "not a price", "free", "$", None, 12.5, "-19.99"],
    )
    def test_invalid_prices_return_none(self, raw):
        assert clean_price(raw) is None
