"""Base declarative class, custom PostGIS types, and common mixins for MED-RESCUE."""

from datetime import datetime, timezone
import uuid
from typing import Any
from sqlalchemy import DateTime, MetaData, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import UserDefinedType

# Centralized naming convention for PostgreSQL constraints and indexes
POSTGRES_NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Base declarative class with explicit metadata naming conventions."""

    metadata = MetaData(naming_convention=POSTGRES_NAMING_CONVENTION)


class PostGISGeometry(UserDefinedType):
    """PostGIS Geometry column type representation for WGS84 EPSG:4326 points.

    Supports both native GeoAlchemy2 environments and standard SQLAlchemy DDL generation.
    """

    def __init__(self, geometry_type: str = "POINT", srid: int = 4326, spatial_index: bool = True):
        self.geometry_type = geometry_type.upper()
        self.srid = srid
        self.spatial_index = spatial_index

    def get_col_spec(self, **kw: Any) -> str:
        return f"geometry({self.geometry_type},{self.srid})"

    def bind_processor(self, dialect: Any) -> Any:  # noqa: ARG002
        def process(value: Any) -> Any:
            if value is None:
                return None
            if isinstance(value, str):
                return value
            # Expecting tuple/list of (longitude, latitude)
            if isinstance(value, (tuple, list)) and len(value) >= 2:
                lng, lat = value[0], value[1]
                return f"SRID={self.srid};POINT({lng} {lat})"
            return value

        return process

    def result_processor(self, dialect: Any, coltype: Any) -> Any:  # noqa: ARG002
        def process(value: Any) -> Any:
            return value

        return process


class TimestampMixin:
    """Mixin for entity auditing timestamps."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class UUIDPrimaryKeyMixin:
    """Mixin for UUIDv4 primary keys."""

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
