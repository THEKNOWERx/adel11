"""Initial MED-RESCUE Database Schema Migration with PostGIS.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-11-18 17:30:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 0. Ensure PostGIS and UUID extensions exist
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis;")
    op.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";')

    # ==========================================
    # 1. IDENTITY DOMAIN
    # ==========================================
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("phone", sa.String(20), unique=True, nullable=False),
        sa.Column("email", sa.String(255), unique=True, nullable=True),
        sa.Column("password_hash", sa.String(255), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("is_verified", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("preferred_locale", sa.String(5), server_default="ar", nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "preferred_locale IN ('ar', 'en')", name="ck_users_check_user_preferred_locale"
        ),
    )
    op.create_index("ix_users_phone", "users", ["phone"])
    op.create_index("ix_users_email", "users", ["email"])

    op.create_table(
        "citizen_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            unique=True,
            nullable=False,
        ),
        sa.Column("first_name", sa.String(100), nullable=False),
        sa.Column("last_name", sa.String(100), nullable=False),
        sa.Column("date_of_birth", sa.Date(), nullable=True),
        sa.Column("blood_type", sa.String(5), nullable=True),
        sa.Column("emergency_contact_phone", sa.String(20), nullable=True),
        sa.Column("emergency_contact_name", sa.String(100), nullable=True),
        sa.Column("known_allergies_encrypted", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "blood_type IS NULL OR blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')",
            name="ck_citizen_profiles_blood_type",
        ),
    )
    op.create_index("ix_citizen_profiles_user_id", "citizen_profiles", ["user_id"])

    op.create_table(
        "responder_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            unique=True,
            nullable=False,
        ),
        sa.Column("first_name", sa.String(100), nullable=False),
        sa.Column("last_name", sa.String(100), nullable=False),
        sa.Column("national_id_hash", sa.String(64), unique=True, nullable=False),
        sa.Column("national_id_masked", sa.String(20), nullable=False),
        sa.Column("profession", sa.String(50), nullable=False),
        sa.Column("license_number", sa.String(50), unique=True, nullable=False),
        sa.Column("is_on_duty", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("operating_radius_meters", sa.Integer(), server_default="5000", nullable=False),
        sa.Column("verification_status", sa.String(20), server_default="PENDING", nullable=False),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "verified_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "profession IN ('PHYSICIAN', 'NURSE', 'PARAMEDIC', 'EMT', 'CERTIFIED_VOLUNTEER')",
            name="ck_responder_profiles_profession",
        ),
        sa.CheckConstraint(
            "verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED')",
            name="ck_responder_profiles_verification_status",
        ),
        sa.CheckConstraint(
            "operating_radius_meters >= 500 AND operating_radius_meters <= 25000",
            name="ck_responder_profiles_radius_range",
        ),
    )
    op.create_index("ix_responder_profiles_is_on_duty", "responder_profiles", ["is_on_duty"])
    op.create_index(
        "ix_responder_profiles_verification_status", "responder_profiles", ["verification_status"]
    )
    op.create_index("ix_responder_profiles_user_id", "responder_profiles", ["user_id"])
    op.create_index(
        "ix_responder_profiles_verified_by_user_id", "responder_profiles", ["verified_by_user_id"]
    )

    op.create_table(
        "responder_credentials",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "responder_profile_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("responder_profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("issuing_authority", sa.String(100), nullable=False),
        sa.Column("certificate_type", sa.String(50), nullable=False),
        sa.Column("document_reference_hash", sa.String(64), nullable=False),
        sa.Column("issued_date", sa.Date(), nullable=False),
        sa.Column("expiry_date", sa.Date(), nullable=True),
        sa.Column("is_valid", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "expiry_date IS NULL OR expiry_date >= issued_date",
            name="ck_responder_credentials_date_validity",
        ),
    )
    op.create_index(
        "ix_responder_credentials_responder_profile_id",
        "responder_credentials",
        ["responder_profile_id"],
    )

    op.create_table(
        "organizations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name_ar", sa.String(150), nullable=False),
        sa.Column("name_en", sa.String(150), nullable=False),
        sa.Column("org_type", sa.String(50), nullable=False),
        sa.Column("code", sa.String(50), unique=True, nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "org_type IN ('MINISTRY_OF_HEALTH', 'ROYAL_MEDICAL_SERVICES', 'PRIVATE_HOSPITAL', 'PHARMACY_CHAIN', 'RED_CRESCENT', 'DISPATCH_CENTER')",
            name="ck_organizations_org_type",
        ),
    )
    op.create_index("ix_organizations_code", "organizations", ["code"])

    op.create_table(
        "organization_members",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("membership_role", sa.String(50), server_default="MEMBER", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "organization_id", "user_id", name="uq_organization_members_organization_id_user_id"
        ),
        sa.CheckConstraint(
            "membership_role IN ('ADMIN', 'DISPATCHER', 'SUPERVISOR', 'STAFF', 'MEMBER')",
            name="ck_organization_members_membership_role",
        ),
    )

    op.create_table(
        "roles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(50), unique=True, nullable=False),
        sa.Column("description", sa.String(255), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )

    op.create_table(
        "permissions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "role_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("roles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("resource", sa.String(100), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "role_id", "action", "resource", name="uq_permissions_role_action_resource"
        ),
    )

    op.create_table(
        "user_roles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "role_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("roles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("user_id", "role_id", name="uq_user_roles_user_id_role_id"),
    )

    # ==========================================
    # 2. MEDICAL FACILITIES DOMAIN
    # ==========================================
    op.create_table(
        "healthcare_facilities",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("name_ar", sa.String(200), nullable=False),
        sa.Column("name_en", sa.String(200), nullable=False),
        sa.Column("facility_type", sa.String(50), nullable=False),
        sa.Column("governorate", sa.String(50), nullable=False),
        sa.Column("district", sa.String(100), nullable=True),
        sa.Column("address_description_ar", sa.Text(), nullable=False),
        sa.Column("address_description_en", sa.Text(), nullable=True),
        sa.Column("latitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("longitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("geom", sa.NullType(), nullable=False),  # PostGIS geometry(Point, 4326)
        sa.Column("operating_status", sa.String(30), server_default="NORMAL", nullable=False),
        sa.Column(
            "has_emergency_room", sa.Boolean(), server_default=sa.text("false"), nullable=False
        ),
        sa.Column(
            "has_trauma_center", sa.Boolean(), server_default=sa.text("false"), nullable=False
        ),
        sa.Column("is_24_7", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("is_verified", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="ck_healthcare_facilities_jordan_coordinates",
        ),
        sa.CheckConstraint(
            "governorate IN ('Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan')",
            name="ck_healthcare_facilities_governorate",
        ),
        sa.CheckConstraint(
            "facility_type IN ('EMERGENCY_HOSPITAL', 'PUBLIC_HOSPITAL', 'PRIVATE_HOSPITAL', 'COMPREHENSIVE_CENTER', 'PRIMARY_CENTER', 'PHARMACY_24_7', 'POISON_CENTER')",
            name="ck_healthcare_facilities_facility_type",
        ),
        sa.CheckConstraint(
            "operating_status IN ('NORMAL', 'HIGH_DEMAND', 'CRITICAL_DIVERT', 'CLOSED_TEMPORARY', 'UNVERIFIED')",
            name="ck_healthcare_facilities_operating_status",
        ),
    )
    # Set explicit PostGIS geometry type
    op.execute(
        "ALTER TABLE healthcare_facilities ALTER COLUMN geom TYPE geometry(Point, 4326) USING geom::geometry(Point, 4326);"
    )
    op.execute("CREATE INDEX ix_facility_geom_gist ON healthcare_facilities USING GIST (geom);")
    op.create_index(
        "ix_healthcare_facilities_facility_type", "healthcare_facilities", ["facility_type"]
    )
    op.create_index(
        "ix_healthcare_facilities_governorate", "healthcare_facilities", ["governorate"]
    )
    op.create_index(
        "ix_healthcare_facilities_operating_status", "healthcare_facilities", ["operating_status"]
    )
    op.create_index(
        "ix_healthcare_facilities_has_emergency_room",
        "healthcare_facilities",
        ["has_emergency_room"],
    )
    op.create_index("ix_healthcare_facilities_is_24_7", "healthcare_facilities", ["is_24_7"])

    op.create_table(
        "facility_services",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "facility_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("service_code", sa.String(50), nullable=False),
        sa.Column("service_name_ar", sa.String(100), nullable=False),
        sa.Column("service_name_en", sa.String(100), nullable=False),
        sa.Column(
            "is_available_24_7", sa.Boolean(), server_default=sa.text("false"), nullable=False
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "facility_id", "service_code", name="uq_facility_services_facility_id_service_code"
        ),
        sa.CheckConstraint(
            "service_code IN ('ADULT_ICU', 'PEDIATRIC_ICU', 'EMERGENCY_TRIAGE', 'BURNS_UNIT', 'CATH_LAB', 'ANTIVENOM_SERUM', 'DIALYSIS', 'BLOOD_BANK', 'OXYGEN_SUPPLY')",
            name="ck_facility_services_service_code",
        ),
    )

    op.create_table(
        "facility_operating_hours",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "facility_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("day_of_week", sa.Integer(), nullable=False),
        sa.Column("open_time", sa.Time(), nullable=True),
        sa.Column("close_time", sa.Time(), nullable=True),
        sa.Column("is_24_hours", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("is_closed", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "facility_id", "day_of_week", name="uq_facility_operating_hours_facility_id_day"
        ),
        sa.CheckConstraint(
            "day_of_week >= 0 AND day_of_week <= 6", name="ck_facility_operating_hours_day_range"
        ),
    )

    op.create_table(
        "facility_contacts",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "facility_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("contact_type", sa.String(30), nullable=False),
        sa.Column("phone_number", sa.String(20), nullable=False),
        sa.Column("extension", sa.String(10), nullable=True),
        sa.Column(
            "is_primary_emergency", sa.Boolean(), server_default=sa.text("false"), nullable=False
        ),
        sa.Column("is_verified", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "contact_type IN ('EMERGENCY_DESK', 'AMBULANCE_INTAKE', 'POISON_HOTLINE', 'RECEPTION', 'PHARMACY_NIGHT_LINE')",
            name="ck_facility_contacts_contact_type",
        ),
    )
    op.create_index("ix_facility_contacts_facility_id", "facility_contacts", ["facility_id"])

    op.create_table(
        "facility_verification_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "facility_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "verified_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("verification_source", sa.String(100), nullable=False),
        sa.Column("verification_notes", sa.Text(), nullable=True),
        sa.Column("valid_until", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index(
        "ix_facility_verification_records_facility_id",
        "facility_verification_records",
        ["facility_id"],
    )
    op.create_index(
        "ix_facility_verification_records_verified_by_user_id",
        "facility_verification_records",
        ["verified_by_user_id"],
    )

    # ==========================================
    # 3. EMERGENCY INCIDENT DOMAIN
    # ==========================================
    op.create_table(
        "incidents",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("idempotency_key", sa.String(64), unique=True, nullable=False),
        sa.Column(
            "citizen_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("status", sa.String(30), server_default="SUBMITTED", nullable=False),
        sa.Column("category", sa.String(50), nullable=False),
        sa.Column("severity_level", sa.String(20), server_default="ESI_2", nullable=False),
        sa.Column("governorate", sa.String(50), nullable=False),
        sa.Column(
            "assigned_responder_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("responder_profiles.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "destination_facility_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("healthcare_facilities.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("cdd_reference_number", sa.String(50), nullable=True),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancellation_reason", sa.String(255), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="ck_incidents_status",
        ),
        sa.CheckConstraint(
            "category IN ('CARDIAC_CHEST_PAIN', 'RESPIRATORY_DISTRESS', 'CHOKING_AIRWAY', 'TRAUMA_HEAVY_BLEEDING', 'BURNS', 'POISONING_ENVENOMATION', 'UNCONSCIOUS_FAINTING', 'PEDIATRIC_EMERGENCY', 'OTHER')",
            name="ck_incidents_category",
        ),
        sa.CheckConstraint(
            "severity_level IN ('ESI_1', 'ESI_2', 'ESI_3', 'ESI_4', 'ESI_5')",
            name="ck_incidents_severity",
        ),
        sa.CheckConstraint(
            "governorate IN ('Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan')",
            name="ck_incidents_governorate",
        ),
    )
    op.create_index("ix_incidents_idempotency_key", "incidents", ["idempotency_key"])
    op.create_index("ix_incidents_status", "incidents", ["status"])
    op.create_index("ix_incidents_category", "incidents", ["category"])
    op.create_index("ix_incidents_governorate", "incidents", ["governorate"])
    op.create_index("ix_incidents_assigned_responder_id", "incidents", ["assigned_responder_id"])
    op.create_index(
        "ix_incidents_destination_facility_id", "incidents", ["destination_facility_id"]
    )
    op.create_index("ix_incidents_resolved_at", "incidents", ["resolved_at"])

    op.create_table(
        "incident_locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="CASCADE"),
            unique=True,
            nullable=False,
        ),
        sa.Column("latitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("longitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("geom", sa.NullType(), nullable=False),
        sa.Column("accuracy_meters", sa.Numeric(6, 2), nullable=True),
        sa.Column("landmark_ar", sa.String(255), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="ck_incident_locations_jordan_bounds",
        ),
    )
    op.execute(
        "ALTER TABLE incident_locations ALTER COLUMN geom TYPE geometry(Point, 4326) USING geom::geometry(Point, 4326);"
    )
    op.execute(
        "CREATE INDEX ix_incident_location_geom_gist ON incident_locations USING GIST (geom);"
    )

    op.create_table(
        "incident_assignments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "responder_profile_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("responder_profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("assignment_status", sa.String(30), server_default="OFFERED", nullable=False),
        sa.Column(
            "offered_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("responded_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("distance_meters_at_offer", sa.Integer(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "incident_id", "responder_profile_id", name="uq_incident_assignments_incident_responder"
        ),
        sa.CheckConstraint(
            "assignment_status IN ('OFFERED', 'ACCEPTED', 'DECLINED', 'TIMED_OUT', 'CANCELLED')",
            name="ck_incident_assignments_status",
        ),
    )
    op.create_index("ix_incident_assignments_status", "incident_assignments", ["assignment_status"])

    op.create_table(
        "incident_status_history",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("from_status", sa.String(30), nullable=True),
        sa.Column("to_status", sa.String(30), nullable=False),
        sa.Column(
            "changed_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("reason", sa.String(255), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "from_status IS NULL OR from_status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="ck_history_from_status",
        ),
        sa.CheckConstraint(
            "to_status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="ck_history_to_status",
        ),
    )
    op.create_index(
        "ix_incident_status_history_incident_id", "incident_status_history", ["incident_id"]
    )
    op.create_index(
        "ix_incident_status_history_changed_by_user_id",
        "incident_status_history",
        ["changed_by_user_id"],
    )

    op.create_table(
        "responder_locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "responder_profile_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("responder_profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("latitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("longitude", sa.Numeric(10, 7), nullable=False),
        sa.Column("geom", sa.NullType(), nullable=False),
        sa.Column("speed_kmh", sa.Numeric(5, 2), nullable=True),
        sa.Column("bearing_degrees", sa.Numeric(5, 2), nullable=True),
        sa.Column(
            "recorded_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="ck_responder_locations_jordan_bounds",
        ),
    )
    op.execute(
        "ALTER TABLE responder_locations ALTER COLUMN geom TYPE geometry(Point, 4326) USING geom::geometry(Point, 4326);"
    )
    op.execute(
        "CREATE INDEX ix_responder_location_geom_gist ON responder_locations USING GIST (geom);"
    )
    op.execute(
        "CREATE INDEX ix_responder_locations_incident_id ON responder_locations (incident_id);"
    )
    op.create_index("ix_responder_locations_recorded_at", "responder_locations", ["recorded_at"])

    op.create_table(
        "incident_notes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "author_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("note_type", sa.String(30), server_default="OPERATIONAL", nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "note_type IN ('OPERATIONAL', 'HANDOVER_RECORD', 'FIRST_AID_ACTION', 'DISPATCHER_LOG')",
            name="ck_incident_notes_note_type",
        ),
    )
    op.create_index("ix_incident_notes_incident_id", "incident_notes", ["incident_id"])
    op.create_index("ix_incident_notes_author_user_id", "incident_notes", ["author_user_id"])

    # ==========================================
    # 4. MEDICAL CONTENT DOMAIN
    # ==========================================
    op.create_table(
        "first_aid_categories",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("code", sa.String(50), unique=True, nullable=False),
        sa.Column("name_ar", sa.String(100), nullable=False),
        sa.Column("name_en", sa.String(100), nullable=False),
        sa.Column("icon_name", sa.String(50), nullable=False),
        sa.Column("display_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_first_aid_categories_code", "first_aid_categories", ["code"])

    op.create_table(
        "first_aid_articles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "category_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("first_aid_categories.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("slug", sa.String(100), unique=True, nullable=False),
        sa.Column("title_ar", sa.String(200), nullable=False),
        sa.Column("title_en", sa.String(200), nullable=False),
        sa.Column("summary_ar", sa.Text(), nullable=False),
        sa.Column("summary_en", sa.Text(), nullable=False),
        sa.Column("content_markdown_ar", sa.Text(), nullable=False),
        sa.Column("content_markdown_en", sa.Text(), nullable=False),
        sa.Column("disclaimer_ar", sa.Text(), nullable=False),
        sa.Column("current_version", sa.Integer(), server_default="1", nullable=False),
        sa.Column("is_published", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_first_aid_articles_slug", "first_aid_articles", ["slug"])
    op.create_index("ix_first_aid_articles_is_published", "first_aid_articles", ["is_published"])
    op.create_index("ix_first_aid_articles_category_id", "first_aid_articles", ["category_id"])

    op.create_table(
        "medical_reviewers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            unique=True,
            nullable=False,
        ),
        sa.Column("syndicate_id", sa.String(50), unique=True, nullable=False),
        sa.Column("clinical_specialty", sa.String(100), nullable=False),
        sa.Column(
            "is_active_reviewer", sa.Boolean(), server_default=sa.text("true"), nullable=False
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )

    op.create_table(
        "medical_reviews",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "article_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("first_aid_articles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "reviewer_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("medical_reviewers.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("version_reviewed", sa.Integer(), nullable=False),
        sa.Column("review_status", sa.String(30), nullable=False),
        sa.Column("clinical_comments", sa.Text(), nullable=True),
        sa.Column(
            "reviewed_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "review_status IN ('APPROVED', 'CHANGES_REQUIRED', 'REJECTED')",
            name="ck_medical_reviews_status",
        ),
    )
    op.create_index("ix_medical_reviews_article_id", "medical_reviews", ["article_id"])
    op.create_index("ix_medical_reviews_reviewer_id", "medical_reviews", ["reviewer_id"])

    op.create_table(
        "content_versions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "article_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("first_aid_articles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("version_number", sa.Integer(), nullable=False),
        sa.Column("content_hash", sa.String(64), nullable=False),
        sa.Column("bundle_etag", sa.String(64), nullable=False),
        sa.Column("change_summary", sa.String(255), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "article_id", "version_number", name="uq_content_versions_article_version"
        ),
    )

    # ==========================================
    # 5. PRIVACY & COMPLIANCE DOMAIN
    # ==========================================
    op.create_table(
        "consent_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("consent_purpose", sa.String(50), nullable=False),
        sa.Column("is_granted", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "granted_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ip_address_hash", sa.String(64), nullable=False),
        sa.Column("user_agent", sa.String(255), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "consent_purpose IN ('EMERGENCY_TELEMETRY', 'NON_URGENT_HEALTH_PROFILE', 'EMERGENCY_CONTACT_NOTIFY', 'ANONYMIZED_QUALITY_METRICS')",
            name="ck_consent_records_purpose",
        ),
    )
    op.create_index("ix_consent_records_user_id", "consent_records", ["user_id"])
    op.create_index(
        "uq_user_active_consent",
        "consent_records",
        ["user_id", "consent_purpose"],
        unique=True,
        postgresql_where=sa.text("is_granted = true AND revoked_at IS NULL"),
    )

    op.create_table(
        "privacy_requests",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("request_type", sa.String(30), nullable=False),
        sa.Column("status", sa.String(30), server_default="RECEIVED", nullable=False),
        sa.Column(
            "requested_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("fulfillment_notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "request_type IN ('DATA_EXPORT', 'RIGHT_TO_ERASURE', 'RECTIFICATION', 'CONSENT_WITHDRAWAL')",
            name="ck_privacy_requests_type",
        ),
        sa.CheckConstraint(
            "status IN ('RECEIVED', 'UNDER_REVIEW', 'FULFILLED', 'REJECTED_LEGAL_OVERRIDE')",
            name="ck_privacy_requests_status",
        ),
    )
    op.create_index("ix_privacy_requests_user_id", "privacy_requests", ["user_id"])

    op.create_table(
        "data_retention_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("table_name", sa.String(100), unique=True, nullable=False),
        sa.Column("retention_period_days", sa.Integer(), nullable=False),
        sa.Column("last_purged_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("records_purged_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("purge_status", sa.String(30), server_default="ACTIVE", nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint("retention_period_days >= 0", name="ck_data_retention_days_positive"),
    )

    # ==========================================
    # 6. SYSTEM & AUDIT DOMAIN
    # ==========================================
    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "actor_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("actor_role", sa.String(50), nullable=False),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("resource_type", sa.String(100), nullable=False),
        sa.Column("resource_id", sa.String(100), nullable=False),
        sa.Column("old_state", postgresql.JSONB(), nullable=True),
        sa.Column("new_state", postgresql.JSONB(), nullable=True),
        sa.Column("correlation_id", sa.String(64), nullable=False),
        sa.Column("ip_address_hash", sa.String(64), nullable=False),
        sa.Column(
            "timestamp", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_audit_logs_actor_user_id", "audit_logs", ["actor_user_id"])
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"])
    op.create_index("ix_audit_logs_resource_type", "audit_logs", ["resource_type"])
    op.create_index("ix_audit_logs_resource_id", "audit_logs", ["resource_id"])
    op.create_index("ix_audit_logs_correlation_id", "audit_logs", ["correlation_id"])
    op.create_index("ix_audit_logs_timestamp", "audit_logs", ["timestamp"])

    op.create_table(
        "device_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("device_fingerprint_hash", sa.String(64), nullable=False),
        sa.Column("refresh_token_hash", sa.String(64), unique=True, nullable=False),
        sa.Column("push_token_hash", sa.String(64), nullable=True),
        sa.Column("device_platform", sa.String(20), nullable=False),
        sa.Column("app_version", sa.String(20), nullable=False),
        sa.Column("is_revoked", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "device_platform IN ('IOS', 'ANDROID', 'WEB_ADMIN')", name="ck_device_sessions_platform"
        ),
    )
    op.create_index("ix_device_sessions_user_id", "device_sessions", ["user_id"])
    op.create_index(
        "ix_device_sessions_refresh_token_hash", "device_sessions", ["refresh_token_hash"]
    )
    op.create_index("ix_device_sessions_is_revoked", "device_sessions", ["is_revoked"])

    op.create_table(
        "notifications",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("notification_type", sa.String(50), nullable=False),
        sa.Column("priority", sa.String(20), server_default="STANDARD", nullable=False),
        sa.Column("title_ar", sa.String(200), nullable=False),
        sa.Column("title_en", sa.String(200), nullable=False),
        sa.Column("body_ar", sa.Text(), nullable=False),
        sa.Column("body_en", sa.Text(), nullable=False),
        sa.Column("payload", postgresql.JSONB(), nullable=True),
        sa.Column("is_read", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "priority IN ('LOW', 'STANDARD', 'HIGH', 'CRITICAL_VOIP')",
            name="ck_notifications_priority",
        ),
    )
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"])
    op.create_index("ix_notifications_is_read", "notifications", ["is_read"])

    op.create_table(
        "system_settings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("key", sa.String(100), unique=True, nullable=False),
        sa.Column("value", postgresql.JSONB(), nullable=False),
        sa.Column("description", sa.String(255), nullable=False),
        sa.Column("is_encrypted", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_system_settings_key", "system_settings", ["key"])


def downgrade() -> None:
    # Drop in reverse topological dependency order
    op.drop_table("system_settings")
    op.drop_table("notifications")
    op.drop_table("device_sessions")
    op.drop_table("audit_logs")
    op.drop_table("data_retention_records")
    op.drop_table("privacy_requests")
    op.drop_table("consent_records")
    op.drop_table("content_versions")
    op.drop_table("medical_reviews")
    op.drop_table("medical_reviewers")
    op.drop_table("first_aid_articles")
    op.drop_table("first_aid_categories")
    op.drop_table("incident_notes")
    op.drop_table("responder_locations")
    op.drop_table("incident_status_history")
    op.drop_table("incident_assignments")
    op.drop_table("incident_locations")
    op.drop_table("incidents")
    op.drop_table("facility_verification_records")
    op.drop_table("facility_contacts")
    op.drop_table("facility_operating_hours")
    op.drop_table("facility_services")
    op.drop_table("healthcare_facilities")
    op.drop_table("user_roles")
    op.drop_table("permissions")
    op.drop_table("roles")
    op.drop_table("organization_members")
    op.drop_table("organizations")
    op.drop_table("responder_credentials")
    op.drop_table("responder_profiles")
    op.drop_table("citizen_profiles")
    op.drop_table("users")
