"""Identity, Access Management, and User Profile SQLAlchemy models."""

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.facilities import HealthcareFacility
    from app.models.system import DeviceSession


class User(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Core user identity entity across all actor classes."""

    __tablename__ = "users"

    phone: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, index=True, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )  # Null for guest / OTP-only users
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    preferred_locale: Mapped[str] = mapped_column(String(5), default="ar", nullable=False)

    # Relationships
    citizen_profile: Mapped["CitizenProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    responder_profile: Mapped["ResponderProfile | None"] = relationship(
        back_populates="user",
        uselist=False,
        foreign_keys="ResponderProfile.user_id",
        cascade="all, delete-orphan",
    )
    user_roles: Mapped[list["UserRole"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    organization_memberships: Mapped[list["OrganizationMember"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    device_sessions: Mapped[list["DeviceSession"]] = relationship(
        "DeviceSession", back_populates="user", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "preferred_locale IN ('ar', 'en')",
            name="check_user_preferred_locale",
        ),
        CheckConstraint(
            "phone ~* '^\\+?9627[789]\\d{7}$' OR phone ~* '^07[789]\\d{7}$'",
            name="check_jordan_phone_format",
        ),
    )


class CitizenProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Optional non-urgent profile for citizens (allergies, emergency contacts).

    Strict Jordan PDPL compliance: zero mandatory PHI; emergency access never gated.
    """

    __tablename__ = "citizen_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    blood_type: Mapped[str | None] = mapped_column(String(5), nullable=True)
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    emergency_contact_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    known_allergies_encrypted: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )  # AES-256 encrypted payload

    user: Mapped["User"] = relationship(back_populates="citizen_profile")

    __table_args__ = (
        CheckConstraint(
            "blood_type IS NULL OR blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')",
            name="check_citizen_blood_type",
        ),
    )


class ResponderProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Accredited first responder profile (paramedic, physician, certified volunteer)."""

    __tablename__ = "responder_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    national_id_hash: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False
    )  # SHA-256 hash
    national_id_masked: Mapped[str] = mapped_column(String(20), nullable=False)  # e.g. "******1234"
    profession: Mapped[str] = mapped_column(String(50), nullable=False)
    license_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    is_on_duty: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    operating_radius_meters: Mapped[int] = mapped_column(Integer, default=5000, nullable=False)
    vehicle_type: Mapped[str | None] = mapped_column(String(30), nullable=True)
    vehicle_plate: Mapped[str | None] = mapped_column(String(20), nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(20), default="PENDING", nullable=False, index=True
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    user: Mapped["User"] = relationship(back_populates="responder_profile", foreign_keys=[user_id])
    credentials: Mapped[list["ResponderCredential"]] = relationship(
        back_populates="responder", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "profession IN ('PHYSICIAN', 'NURSE', 'PARAMEDIC', 'EMT', 'CERTIFIED_VOLUNTEER')",
            name="check_responder_profession",
        ),
        CheckConstraint(
            "verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED')",
            name="check_responder_verification_status",
        ),
        CheckConstraint(
            "operating_radius_meters >= 500 AND operating_radius_meters <= 25000",
            name="check_responder_radius_range",
        ),
        CheckConstraint(
            "vehicle_type IS NULL OR vehicle_type IN ('ALS_AMBULANCE', 'BLS_AMBULANCE', 'PATIENT_TRANSPORT_VAN')",
            name="check_responder_vehicle_type",
        ),
    )


class ResponderCredential(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Clinical certification, Syndicate ID, and medical licensing records."""

    __tablename__ = "responder_credentials"

    responder_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("responder_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    issuing_authority: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g. "Jordan Medical Association"
    certificate_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # e.g. "BLS", "ACLS", "PHTLS"
    document_reference_hash: Mapped[str] = mapped_column(
        String(64), nullable=False
    )  # Encrypted storage key
    issued_date: Mapped[date] = mapped_column(Date, nullable=False)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_valid: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    responder: Mapped["ResponderProfile"] = relationship(back_populates="credentials")

    __table_args__ = (
        CheckConstraint(
            "expiry_date IS NULL OR expiry_date >= issued_date",
            name="check_credential_date_validity",
        ),
    )


class Organization(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Healthcare entity tenant (e.g. Ministry of Health, Hospital, Jordan Red Crescent)."""

    __tablename__ = "organizations"

    name_ar: Mapped[str] = mapped_column(String(150), nullable=False)
    name_en: Mapped[str] = mapped_column(String(150), nullable=False)
    org_type: Mapped[str] = mapped_column(String(50), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    members: Mapped[list["OrganizationMember"]] = relationship(
        back_populates="organization", cascade="all, delete-orphan"
    )
    facilities: Mapped[list["HealthcareFacility"]] = relationship(
        "HealthcareFacility", back_populates="organization"
    )

    __table_args__ = (
        CheckConstraint(
            "org_type IN ('MINISTRY_OF_HEALTH', 'ROYAL_MEDICAL_SERVICES', 'PRIVATE_HOSPITAL', 'PHARMACY_CHAIN', 'RED_CRESCENT', 'DISPATCH_CENTER', 'PRIVATE_AMBULANCE_COMPANY')",
            name="check_organization_type",
        ),
    )


class OrganizationMember(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Associates users with organizations for multi-tenant isolation."""

    __tablename__ = "organization_members"

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    membership_role: Mapped[str] = mapped_column(String(50), default="MEMBER", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    organization: Mapped["Organization"] = relationship(back_populates="members")
    user: Mapped["User"] = relationship(back_populates="organization_memberships")

    __table_args__ = (
        Index("uq_org_member", "organization_id", "user_id", unique=True),
        CheckConstraint(
            "membership_role IN ('ADMIN', 'DISPATCHER', 'SUPERVISOR', 'STAFF', 'MEMBER')",
            name="check_org_membership_role",
        ),
    )


class Role(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """RBAC Role entity."""

    __tablename__ = "roles"

    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)

    user_roles: Mapped[list["UserRole"]] = relationship(
        back_populates="role", cascade="all, delete-orphan"
    )
    permissions: Mapped[list["Permission"]] = relationship(
        back_populates="role", cascade="all, delete-orphan"
    )


class Permission(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """RBAC Permission entity bound to a Role."""

    __tablename__ = "permissions"

    role_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roles.id", ondelete="CASCADE"),
        nullable=False,
    )
    action: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g. "incident:manual_escalate"
    resource: Mapped[str] = mapped_column(String(100), nullable=False)  # e.g. "incidents"

    role: Mapped["Role"] = relationship(back_populates="permissions")

    __table_args__ = (Index("uq_role_permission", "role_id", "action", "resource", unique=True),)


class UserRole(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Maps users to RBAC roles."""

    __tablename__ = "user_roles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    role_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roles.id", ondelete="CASCADE"),
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="user_roles")
    role: Mapped["Role"] = relationship(back_populates="user_roles")

    __table_args__ = (Index("uq_user_role", "user_id", "role_id", unique=True),)
