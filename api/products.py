
"""Products API: CRUD for tracked products."""

from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models.notification import Notification
from models.price_history import PriceHistory
from models.product import Product
from models.user import User
from schemas.product import (
    PriceUpdate,
    PriceUpdateResponse,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
    ProductWithHistory,
)
from services.auth import get_current_user
from services.rate_limit import limiter
from worker.tasks import check_single_product, send_price_alert_email

router = APIRouter(prefix="/products", tags=["products"])


def _get_product_or_404(
    product_id: int,
    current_user: User,
    db: Session,
    *,
    load_history: bool = False,
) -> Product:
    """Load product by id; ensure it belongs to current_user. Raise 404 otherwise."""
    query = db.query(Product).filter(
        Product.id == product_id,
        Product.user_id == current_user.id,
    )
    if load_history:
        query = query.options(joinedload(Product.price_history))
    product = query.first()
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )
    return product


@router.post(
    "",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a product",
)
@limiter.limit("20/minute")
def create_product(
    request: Request,
    product_data: ProductCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ProductResponse:
    """
    Add a product to track. The product is associated with the current user.
    """
    product_count = db.query(Product).filter(Product.user_id == current_user.id).count()
    if product_count >= 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product limit reached. You can track up to 50 products.",
        )

    now = datetime.now(timezone.utc)
    product = Product(
        user_id=current_user.id,
        url=str(product_data.url),
        name=product_data.name,
        target_price=product_data.target_price,
        current_price=product_data.current_price,
        last_checked=now if product_data.current_price is not None else None,
        currency="USD",
    )
    db.add(product)
    db.commit()
    db.refresh(product)

    if product_data.current_price is not None:
        db.add(
            PriceHistory(
                product_id=product.id,
                price=product_data.current_price,
                scraped_at=now,
            )
        )
        db.commit()

    check_single_product.delay(product.id)
    return product


@router.get(
    "",
    response_model=list[ProductResponse],
    summary="List my products",
)
@limiter.limit("60/minute")
def list_products(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[ProductResponse]:
    """
    Return all products tracked by the current user.
    """
    products = db.query(Product).filter(Product.user_id == current_user.id).all()
    return products


@router.get(
    "/{product_id}",
    response_model=ProductWithHistory,
    summary="Get product by ID",
)
@limiter.limit("60/minute")
def get_product(
    request: Request,
    product_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ProductWithHistory:
    """
    Get a single product by ID. Returns 404 if not found or not owned by current user.
    Includes price history.
    """
    product = _get_product_or_404(product_id, current_user, db, load_history=True)
    return product


@router.put(
    "/{product_id}",
    response_model=ProductResponse,
    summary="Update product",
)
@limiter.limit("30/minute")
def update_product(
    request: Request,
    product_id: int,
    product_data: ProductUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ProductResponse:
    """
    Update product fields. Only provided (non-None) fields are updated.
    Returns 404 if product not found or not owned by current user.
    """
    product = _get_product_or_404(product_id, current_user, db)
    if product_data.target_price is not None:
        product.target_price = product_data.target_price
    if product_data.name is not None:
        product.name = product_data.name
    db.commit()
    db.refresh(product)
    return product


@router.patch(
    "/{product_id}/price",
    response_model=PriceUpdateResponse,
    status_code=status.HTTP_200_OK,
    summary="Update product price manually",
)
@limiter.limit("30/minute")
def update_product_price(
    request: Request,
    product_id: int,
    price_data: PriceUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> PriceUpdateResponse:
    """
    Set the product's current price manually. Always appends a price_history entry.
    If the new price is lower than the previous price and (target reached or ≥5% drop),
    creates a notification and returns a price-drop message.
    """
    product = _get_product_or_404(product_id, current_user, db)
    now = datetime.now(timezone.utc)
    new_price = price_data.price
    old_price = float(product.current_price) if product.current_price is not None else None

    product.current_price = new_price
    product.last_checked = now

    db.add(
        PriceHistory(
            product_id=product.id,
            price=new_price,
            scraped_at=now,
        )
    )

    message = "Price updated successfully."
    send_alert = False
    if old_price is not None and new_price < old_price:
        target_reached = (
            product.target_price is not None and new_price <= float(product.target_price)
        )
        drop_pct = (old_price - new_price) / old_price
        significant_drop = drop_pct >= 0.05
        if target_reached or significant_drop:
            db.add(
                Notification(
                    product_id=product.id,
                    old_price=old_price,
                    new_price=new_price,
                    sent_at=now,
                )
            )
            message = "Price drop detected. Notification sent."
            send_alert = True

    db.commit()
    if send_alert:
        send_price_alert_email.delay(product.id, float(old_price), float(new_price))
    db.refresh(product)
    return PriceUpdateResponse(product=product, message=message)


@router.post(
    "/{product_id}/refresh",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger a manual price refresh",
)
@limiter.limit("5/minute")
def refresh_product(
    request: Request,
    product_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    """
    Queue an immediate price scrape for the product.
    Returns 202 straight away — the scrape runs in the background.
    """
    _get_product_or_404(product_id, current_user, db)
    check_single_product.delay(product_id)
    return {"message": "Price refresh queued"}


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete product",
)
@limiter.limit("30/minute")
def delete_product(
    request: Request,
    product_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    """
    Delete a product. Returns 404 if product not found or not owned by current user.
    """
    product = _get_product_or_404(product_id, current_user, db)
    db.delete(product)
    db.commit()
    return {"message": "Product deleted successfully"}
