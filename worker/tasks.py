"""
Celery tasks for wishlist: periodic product checks and price alert emails.
"""

import logging
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import joinedload

from database import SessionLocal
from models.notification import Notification
from models.price_history import PriceHistory
from models.product import Product
from models.user import User
from scraper.base_scraper import scrape_price
from services.email import send_password_reset_email, send_price_drop_alert, send_verification_email, send_welcome_email
from worker.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="worker.tasks.send_welcome_email")
def send_welcome_email_task(user_email: str) -> None:
    success = send_welcome_email(user_email)
    logger.info(f"Welcome email {'sent' if success else 'failed'} to {user_email}")


@celery_app.task(name="worker.tasks.send_verification_email")
def send_verification_email_task(user_email: str, token: str) -> None:
    success = send_verification_email(user_email, token)
    logger.info(f"Verification email {'sent' if success else 'failed'} to {user_email}")


@celery_app.task(name="worker.tasks.send_password_reset_email")
def send_password_reset_email_task(user_email: str, token: str) -> None:
    success = send_password_reset_email(user_email, token)
    logger.info(f"Password reset email {'sent' if success else 'failed'} to {user_email}")


@celery_app.task(name="worker.tasks.check_all_products")
def check_all_products() -> None:
    """
    Enqueue a check for every product. Called by beat every 6 hours.
    """
    db = SessionLocal()
    try:
        products = db.query(Product).all()
        count = len(products)
        logger.info("Queuing price check for %d products", count)
        for product in products:
            check_single_product.delay(product.id)
    finally:
        db.close()


@celery_app.task(name="worker.tasks.check_single_product")
def check_single_product(product_id: int) -> None:
    """
    Scrape price for one product, update DB, and create history/notification if needed.
    """
    db = SessionLocal()
    try:
        product = db.query(Product).filter(Product.id == product_id).first()
        if product is None:
            logger.warning("Product id=%s not found, skipping", product_id)
            return

        price, currency = scrape_price(product.url)
        if price is None:
            logger.debug("No price found for product id=%s url=%s", product_id, product.url)
            return

        now = datetime.now(timezone.utc)
        new_price = float(price)
        old_price = float(product.current_price) if product.current_price is not None else None

        product.current_price = Decimal(str(new_price))
        product.last_checked = now
        if currency:
            product.currency = currency[:3]

        db.add(
            PriceHistory(
                product_id=product.id,
                price=Decimal(str(new_price)),
                scraped_at=now,
            )
        )

        if old_price is not None and new_price < old_price:
            target_reached = (
                product.target_price is not None
                and new_price <= float(product.target_price)
            )
            drop_pct = (old_price - new_price) / old_price
            significant_drop = drop_pct >= 0.05
            if target_reached or significant_drop:
                db.add(
                    Notification(
                        product_id=product.id,
                        old_price=Decimal(str(old_price)),
                        new_price=Decimal(str(new_price)),
                        sent_at=now,
                    )
                )
                db.commit()
                send_price_alert_email.delay(product_id, old_price, new_price)
                logger.info(
                    "Price drop for product id=%s: %s -> %s, notification sent",
                    product_id,
                    old_price,
                    new_price,
                )
                return

        db.commit()
        logger.debug("Updated price for product id=%s: %s", product_id, new_price)
    except Exception as e:
        logger.exception("Error checking product id=%s: %s", product_id, e)
        db.rollback()
    finally:
        db.close()


@celery_app.task(name="worker.tasks.send_price_alert_email")
def send_price_alert_email(
    product_id: int,
    old_price: float,
    new_price: float,
) -> None:
    """
    Load product and user, send price alert email.
    """
    db = SessionLocal()
    try:
        product = (
            db.query(Product)
            .options(joinedload(Product.user))
            .filter(Product.id == product_id)
            .first()
        )
        if product is None:
            logger.warning("Product id=%s not found for email alert", product_id)
            return
        user: User | None = product.user
        if user is None:
            logger.warning("No user for product id=%s", product_id)
            return

        success = send_price_drop_alert(
            user_email=user.email,
            product_name=product.name,
            old_price=old_price,
            new_price=new_price,
            currency=product.currency,
            product_url=product.url
        )
        logger.info(f"Email {'sent' if success else 'failed'} to {user.email}")
    except Exception as e:
        logger.exception("Error sending price alert for product id=%s: %s", product_id, e)
    finally:
        db.close()