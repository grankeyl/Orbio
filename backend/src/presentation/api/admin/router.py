import os
import re
from dishka import FromDishka
from dishka.integrations.fastapi import inject
from fastapi import APIRouter, Depends, HTTPException, Query, Header, responses
from starlette import status

from src.application.dto.admin import AdminPanelDTO, AdminUserListDTO
from src.application.interactors.admin import GetAdminPanelDataInteractor, GetAllUsersInteractor
from src.application.interfaces.auth import InitDataValidator
from src.application.interfaces.user import UserReader
from src.entrypoint.config import Config


admin_router = APIRouter(prefix="/admin", tags=["Admin"])


def get_admin_ids(config) -> set[int]:
    """Администраторы: модераторы из конфига плюс отдельный список ADMIN_IDS (через пробел или запятую)."""
    ids = set(getattr(config.bot, "moderators_chat_id", []))
    for raw in re.split(r"[\s,]+", os.environ.get("ADMIN_IDS", "")):
        if raw.strip().lstrip("-").isdigit():
            ids.add(int(raw))
    return ids

# Dependency to validate Telegram Mini App initData and check admin status
@inject
async def verify_admin_auth(
    telegram_gateway: FromDishka[InitDataValidator],
    user_gateway: FromDishka[UserReader],
    config: FromDishka[Config],
    init_data: str | None = Header(None, alias="X-Telegram-Init-Data"),
) -> int:
    """
    Validates Telegram Mini App initData and checks if user is an admin.
    Returns the admin user ID if authentication and authorization succeed.
    """
    if not init_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Telegram initData header"
        )
    
    try:
        # Validate the initData
        valid_data = telegram_gateway.validate_telegram_user(init_data)
        if not valid_data or not valid_data.user:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, 
                detail="Invalid initData"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"InitData validation failed: {str(e)}"
        )
    
    # Extract user ID from validated data
    user_id = valid_data.user.get("id")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="User ID not found in initData"
        )
    
    # Check if user is in the list of authorized admins
    admin_ids = get_admin_ids(config)
    if user_id not in admin_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not authorized to access admin panel"
        )
    # print(user_id)
    # Verify user exists in database and is not banned
    # user = await user_gateway.get_by_id(user_id)
    # if not user or user.is_banned:
    #     raise HTTPException(
    #         status_code=status.HTTP_403_FORBIDDEN,
    #         detail="Admin user not found or is banned"
    #     )
    
    return user_id

@admin_router.get("/panel-data", response_model=AdminPanelDTO)
@inject
async def get_admin_panel_data(
    interactor: FromDishka[GetAdminPanelDataInteractor],
    admin_user_id: int = Depends(verify_admin_auth)
) -> AdminPanelDTO:
    print(admin_user_id)
    """Retrieve aggregated data for the admin panel."""
    try:
        data = await interactor()
        return data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve admin panel data"
        )

@admin_router.get("/users", response_model=AdminUserListDTO)
@inject
async def get_all_users(
    interactor: FromDishka[GetAllUsersInteractor],
    admin_user_id: int = Depends(verify_admin_auth),
    limit: int = Query(default=50, ge=1, le=200, description="Number of users to return"),
    offset: int = Query(default=0, ge=0, description="Offset for pagination")
) -> AdminUserListDTO:
    """Retrieve a paginated list of all users for the admin panel."""
    try:
        pagination = {"limit": limit, "offset": offset}
        data = await interactor(pagination)
        return data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve user list"
        )


# Redirect root to admin panel
@admin_router.get("/ciuerynwi7yr4")
async def redirect_to_admin_panel():
    return responses.RedirectResponse(url="/static/admin/ciuerynwi7yr4.html")


# ───────────────────────── Полноценная админ-панель ─────────────────────────
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


def _rows(result) -> list[dict]:
    return [dict(r._mapping) for r in result.all()]


@admin_router.get("/overview")
@inject
async def admin_overview(
    session: FromDishka[AsyncSession],
    admin_user_id: int = Depends(verify_admin_auth),
    days: int = Query(default=14, ge=3, le=90),
):
    """Сводка: показатели, продажи по дням, топ коллекций, последние сделки."""
    kpi = (await session.execute(text("""
        select
          (select count(*) from users) as users,
          (select count(*) from users where created_at >= now() - interval '7 days') as new_users_7d,
          (select coalesce(sum(balance), 0) from users) as total_balance,
          (select count(*) from users where is_banned or is_freezed) as restricted_users,
          (select count(*) from orders where is_active and not is_completed) as active_listings,
          (select coalesce(sum(price), 0) from orders where is_active and not is_completed) as listings_value,
          (select count(*) from orders where completed_order_date is not null) as sold,
          (select coalesce(sum(price), 0) from orders where completed_order_date is not null) as volume
    """))).mappings().one()
    series = _rows(await session.execute(text("""
        select d::date as day,
               coalesce(count(h.id), 0) as deals,
               coalesce(sum(h.price), 0) as volume
        from generate_series(current_date - (:n - 1) * interval '1 day', current_date, interval '1 day') d
        left join historys h on h.type::text = 'BUY_GIFT' and h.created_at::date = d::date
        group by d order by d
    """), {"n": days}))
    top = _rows(await session.execute(text("""
        select gift, count(*) as deals, coalesce(sum(price), 0) as volume
        from historys where type::text = 'BUY_GIFT' and gift is not null
        group by gift order by volume desc limit 5
    """)))
    recent = _rows(await session.execute(text("""
        select h.id, h.type::text as type, h.price, h.gift, h.gift_number, h.created_at,
               u.id as user_id, u.username, u.first_name
        from historys h join users u on u.id = h.user_id
        order by h.created_at desc limit 8
    """)))
    return {"kpi": dict(kpi), "series": series, "top": top, "recent": recent}


@admin_router.get("/users/search")
@inject
async def admin_users_search(
    session: FromDishka[AsyncSession],
    admin_user_id: int = Depends(verify_admin_auth),
    q: str = Query(default="", max_length=64),
    sort: str = Query(default="new", pattern="^(new|balance|spent)$"),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    order = {"new": "u.created_at desc", "balance": "u.balance desc", "spent": "spent desc"}[sort]
    params = {"q": f"%{q.lower()}%", "digits": q if q.isdigit() else "-1", "limit": limit, "offset": offset}
    where = "(:q = '%%' or lower(coalesce(u.username,'')) like :q or lower(coalesce(u.first_name,'')) like :q or u.id::text = :digits)"
    total = (await session.execute(text(f"select count(*) from users u where {where}"), params)).scalar_one()
    rows = _rows(await session.execute(text(f"""
        select u.id, u.username, u.first_name, u.photo_url, u.balance, u.role, u.is_freezed, u.is_banned, u.created_at,
               (select count(*) from orders o where o.seller_id = u.id and not o.is_completed) as gifts,
               (select count(*) from orders o where o.seller_id = u.id and o.is_active and not o.is_completed) as listed,
               (select count(*) from historys h where h.user_id = u.id and h.type::text = 'BUY_GIFT') as purchases,
               (select coalesce(sum(h.price), 0) from historys h where h.user_id = u.id and h.type::text = 'BUY_GIFT') as spent
        from users u where {where}
        order by {order} limit :limit offset :offset
    """), params))
    return {"total": total, "items": rows}


class UserStatusDTO(BaseModel):
    frozen: bool | None = None
    banned: bool | None = None


@admin_router.post("/users/{user_id}/status")
@inject
async def admin_user_status(
    user_id: int,
    dto: UserStatusDTO,
    session: FromDishka[AsyncSession],
    config: FromDishka[Config],
    admin_user_id: int = Depends(verify_admin_auth),
):
    """Заморозить/разморозить или забанить/разбанить пользователя. Администраторов менять нельзя."""
    if user_id in get_admin_ids(config):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Нельзя менять статус администратора")
    sets, params = [], {"id": user_id}
    if dto.frozen is not None:
        sets.append("is_freezed = :frozen"); params["frozen"] = dto.frozen
    if dto.banned is not None:
        sets.append("is_banned = :banned"); params["banned"] = dto.banned
    if not sets:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Нечего менять")
    res = await session.execute(text(f"update users set {', '.join(sets)} where id = :id returning id, is_freezed, is_banned"), params)
    row = res.mappings().first()
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    await session.commit()
    return dict(row)


@admin_router.get("/gifts")
@inject
async def admin_gifts(
    session: FromDishka[AsyncSession],
    admin_user_id: int = Depends(verify_admin_auth),
    state: str = Query(default="active", pattern="^(active|sold)$"),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    cond = "o.is_active and not o.is_completed" if state == "active" else "o.completed_order_date is not null"
    order = "o.created_at desc" if state == "active" else "o.completed_order_date desc"
    total = (await session.execute(text(f"select count(*) from orders o where {cond}"))).scalar_one()
    rows = _rows(await session.execute(text(f"""
        select o.id, o.type, o.number, o.price, o.model_name, o.background_name, o.created_at, o.completed_order_date,
               o.seller_id, u.username, u.first_name
        from orders o left join users u on u.id = o.seller_id
        where {cond} order by {order} limit :limit offset :offset
    """), {"limit": limit, "offset": offset}))
    return {"total": total, "items": rows}


@admin_router.get("/deals")
@inject
async def admin_deals(
    session: FromDishka[AsyncSession],
    admin_user_id: int = Depends(verify_admin_auth),
    kind: str = Query(default="all", pattern="^(all|BUY_GIFT|SELL_GIFT|WITHDRAW)$"),
    limit: int = Query(default=40, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    cond = "true" if kind == "all" else "h.type::text = :kind"
    params = {"kind": kind, "limit": limit, "offset": offset}
    total = (await session.execute(text(f"select count(*) from historys h where {cond}"), params)).scalar_one()
    rows = _rows(await session.execute(text(f"""
        select h.id, h.type::text as type, h.price, h.gift, h.gift_number, h.model_name, h.created_at,
               u.id as user_id, u.username, u.first_name
        from historys h join users u on u.id = h.user_id
        where {cond} order by h.created_at desc limit :limit offset :offset
    """), params))
    return {"total": total, "items": rows}


@admin_router.get("/admins")
@inject
async def admin_admins(
    session: FromDishka[AsyncSession],
    config: FromDishka[Config],
    admin_user_id: int = Depends(verify_admin_auth),
):
    ids = sorted(get_admin_ids(config))
    rows = _rows(await session.execute(text("select id, username, first_name, photo_url, created_at from users where id = any(:ids)"), {"ids": ids}))
    known = {r["id"]: r for r in rows}
    return {"me": admin_user_id, "items": [known.get(i) or {"id": i, "username": None, "first_name": None, "photo_url": None, "created_at": None} for i in ids]}
