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

    subject = f"Price Drop Alert! {product_name}"
    
    body = f"""Hi there!

Great news! The price dropped on:

{product_name}
Old Price: {old_price:.2f} {currency}
New Price: {new_price:.2f} {currency}
You save: {savings_amount:.2f} {currency} ({savings_percent:.1f}% off)

Check it out: {product_url}

Happy shopping!
"""

    result = asyncio.run(send_email(user_email, subject, body))
    return result