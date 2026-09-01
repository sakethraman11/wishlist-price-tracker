import asyncio
import logging
import os
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import aiosmtplib
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# SMTP Configuration
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")

# Base URL of the deployed frontend, used to build clickable links in emails.
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")


async def send_email(to_email: str, subject: str, body: str) -> bool:
    """Send an email using SMTP."""
    try:
        message = MIMEMultipart()
        message["From"] = SMTP_USER
        message["To"] = to_email
        message["Subject"] = subject
        message.attach(MIMEText(body, "plain"))

        # Connect without TLS first, then upgrade with STARTTLS
        smtp = aiosmtplib.SMTP(
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            use_tls=False,
            start_tls=False
        )
        await smtp.connect()
        await smtp.starttls()
        await smtp.login(SMTP_USER, SMTP_PASSWORD)
        await smtp.send_message(message)
        await smtp.quit()
        
        logger.info(f"Email sent successfully to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False

def send_welcome_email(user_email: str) -> bool:
    """Send a welcome email to a newly registered user."""
    subject = "Welcome to Dealio! 🏷️"
    body = f"""Hi there!

Welcome to Dealio — your personal price tracker.

Here's what you can do:
  • Add product URLs to track
  • Set a target price and we'll alert you when it's hit
  • Get notified when prices drop 5% or more

Happy saving!
— The Dealio Team
"""
    result = asyncio.run(send_email(user_email, subject, body))
    return result


def send_verification_email(user_email: str, token: str) -> bool:
    """Send an email verification link to a newly registered user."""
    subject = "Verify your Dealio email"
    link = f"{FRONTEND_URL}/verify-email?token={token}"
    body = f"""Hi there!

Please verify your email to activate your Dealio account.

Verify your email: {link}

This link expires in 24 hours.

— The Dealio Team
"""
    result = asyncio.run(send_email(user_email, subject, body))
    return result


def send_password_reset_email(user_email: str, token: str) -> bool:
    """Send a password reset link to a user who requested one."""
    subject = "Reset your Dealio password"
    link = f"{FRONTEND_URL}/reset-password?token={token}"
    body = f"""Hi there!

We received a request to reset your Dealio password.

Reset your password: {link}

This link expires in 1 hour. If you didn't request this, you can ignore this email.

— The Dealio Team
"""
    result = asyncio.run(send_email(user_email, subject, body))
    return result


def send_price_drop_alert(
    user_email: str,
    product_name: str,
    old_price: float,
    new_price: float,
    currency: str,
    product_url: str
) -> bool:
    """Send a price drop alert email."""
    savings_amount = old_price - new_price
    savings_percent = (savings_amount / old_price) * 100

    subject = f"🏷️ Price Drop: {product_name}"

    body = f"""Hi there!

Great news — Dealio spotted a price drop!

{product_name}
Old Price: {old_price:.2f} {currency}
New Price: {new_price:.2f} {currency}
You save: {savings_amount:.2f} {currency} ({savings_percent:.1f}% off)

Check it out: {product_url}

Happy saving!
— The Dealio Team
"""

    result = asyncio.run(send_email(user_email, subject, body))
    return result