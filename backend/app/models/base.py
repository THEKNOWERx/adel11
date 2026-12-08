"""Base declarative class, custom PostGIS types, and common mixins for MED-RESCUE."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import DateTime, MetaData
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.schema import CheckConstraint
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


class PostGISGeometry(UserDefinedType[Any]):
    """PostGIS Geometry column type representation for WGS84 EPSG:4326 points.

    Supports both native GeoAlchemy2 environments and standard SQLAlchemy DDL generation.
    """

    def __init__(self, geometry_type: str = "POINT", srid: int = 4326, spatial_index: bool = True):
        self.geometry_type = geometry_type.upper()
        self.srid = srid
        self.spatial_index = spatial_index

    def get_col_spec(self, **kw: Any) -> str:
        dialect = kw.get("dialect")
        if dialect and dialect.name == "sqlite":
            return "TEXT"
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


# SQLite dialect compilation helpers for testing
@compiles(CheckConstraint, "sqlite")
def compile_check_constraint_sqlite(element: CheckConstraint, compiler: Any, **kw: Any) -> str:
    """Neutralizes PostgreSQL-specific regex (~, ~*) check constraints in SQLite."""
    if "~" in str(element.sqltext):
        return "CHECK (1=1)"
    return str(compiler.visit_check_constraint(element, **kw))


@compiles(JSONB, "sqlite")
def compile_jsonb_sqlite(type_: Any, compiler: Any, **kw: Any) -> str:
    return "JSON"


@compiles(UUID, "sqlite")
def compile_uuid_sqlite(type_: Any, compiler: Any, **kw: Any) -> str:
    return "CHAR(36)"


@compiles(PostGISGeometry, "sqlite")
def compile_postgis_sqlite(type_: Any, compiler: Any, **kw: Any) -> str:
    return "TEXT"


class TimestampMixin:
    """Mixin for entity auditing timestamps."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )


class UUIDPrimaryKeyMixin:
    """Mixin for UUIDv4 primary keys."""

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
