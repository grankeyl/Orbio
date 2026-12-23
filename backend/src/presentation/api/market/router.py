from typing import Annotated

from dishka import FromDishka
from dishka.integrations.fastapi import inject
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette import status

from src.application.common.cart import CartGiftDTO, ResponseCartDTO
from src.application.dto.common import ResponseDTO
from src.application.dto.market import BidDTO, CreateOrderDTO, OrderIdDTO
from src.application.interactors import errors, market
from src.domain.entities.market import BidSuccessDM, OrderDM, ReadOrderDM
from src.presentation.api.market.params import GiftFilterParams, GiftSortParams
from src.infrastructure.models.order import Order


market_router = APIRouter(prefix="/market", tags=["Market"])


@market_router.get("/gifts")
@inject
async def get_all_gifts(
    filters: Annotated[GiftFilterParams, Depends()],
    interactor: FromDishka[market.GetGiftsInteractor]
) -> list[OrderDM]:
    return await interactor(filters)


@market_router.get("/floors")
@inject
async def get_floors(session: FromDishka[AsyncSession]) -> dict[str, dict[str, float | int]]:
    """Floor (минимальная цена) и число лотов по каждой коллекции из активных лотов Orbio."""
    rows = await session.execute(
        select(Order.type, func.min(Order.price), func.count(Order.id))
        .where(Order.is_active.is_(True), Order.is_completed.is_(False), Order.price.is_not(None))
        .group_by(Order.type)
    )
    return {gift_type: {"floor": float(floor), "count": int(count)} for gift_type, floor, count in rows.all()}


@market_router.get("/gifts/{id}")
@inject
async def get_gift_by_id(id: int, interactor: FromDishka[market.GetGiftInteractor]) -> ReadOrderDM:
    try:
        return await interactor(id)
    except errors.NotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(e))


@market_router.post("/gift/buy")
@inject
async def buy_gift(dto: OrderIdDTO, interactor: FromDishka[market.BuyGiftInteractor]) -> ResponseDTO:
    try:
        await interactor(dto.id)
    except (
        errors.NotFoundError,
        errors.NotEnoughBalanceError,
        errors.NotAccessError,
        errors.GiftSendError,
    ) as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))
    return ResponseDTO(success=True)


@market_router.post("/cart/buy")
@inject
async def buy_many_gifts(
    dto: list[CartGiftDTO],
    interactor: FromDishka[market.BuyGiftsFromCartInteractor],
    background_tasks: BackgroundTasks,
) -> ResponseCartDTO:
    try:
        is_success, cart = await interactor(dto, background_tasks)
    except errors.NotEnoughBalanceError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))
    return ResponseCartDTO(success=is_success, cart=cart)