"""SQLAlchemy database engine and async session dependency."""

import inspect
from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import settings

# Transform postgresql+psycopg to async driver string if needed
db_url = settings.DATABASE_URL
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

engine = create_async_engine(
    db_url,
    echo=settings.DEBUG,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    class_=AsyncSession,
)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency yielding an async database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def db_execute(db: Any, stmt: Any) -> Any:
    """Dispatches execution across either AsyncSession or synchronous Session."""
    res = db.execute(stmt)
    if inspect.isawaitable(res):
        return await res
    return res


async def db_commit(db: Any) -> Any:
    """Dispatches commit across either AsyncSession or synchronous Session."""
    res = db.commit()
    if inspect.isawaitable(res):
        return await res
    return res


async def db_flush(db: Any) -> Any:
    """Dispatches flush across either AsyncSession or synchronous Session."""
    res = db.flush()
    if inspect.isawaitable(res):
        return await res
    return res
