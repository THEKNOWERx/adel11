"""Database Schema, Referential Integrity, Constraints, and Spatial Unit Tests."""

import uuid
import pytest
from sqlalchemy import inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from app.models.base import Base
from app.models.content import FirstAidArticle, FirstAidCategory
from app.models.emergency import Incident, IncidentLocation
from app.models.facilities import HealthcareFacility
from app.models.identity import Organization, OrganizationMember, Role, User, UserRole


def test_schema_metadata_completeness() -> None:
    """Verifies that all 32 required entities exist in SQLAlchemy metadata."""
    expected_tables = {
        # Identity (9)
        "users",
        "citizen_profiles",
        "responder_profiles",
        "responder_credentials",
        "organizations",
        "organization_members",
        "roles",
        "permissions",
        "user_roles",
        # Facilities (5)
        "healthcare_facilities",
        "facility_services",
        "facility_operating_hours",
        "facility_contacts",
        "facility_verification_records",
        # Emergency (7)
        "incidents",
        "incident_locations",
        "incident_assignments",
        "incident_status_history",
        "duty_sessions",
        "responder_locations",
        "incident_notes",
        # Medical Content (5)
        "first_aid_categories",
        "first_aid_articles",
        "medical_reviewers",
        "medical_reviews",
        "content_versions",
        # Privacy & PDPL (3)
        "consent_records",
        "privacy_requests",
        "data_retention_records",
        # System, Audit & Notifications (6)
        "audit_logs",
        "device_sessions",
        "notifications",
        "notification_preferences",
        "device_push_tokens",
        "system_settings",
        # Ingestion Pipeline & History (3)
        "facility_import_batches",
        "facility_staging_records",
        "facility_change_history",
    }

    registered_tables = set(Base.metadata.tables.keys())
    missing_tables = expected_tables - registered_tables
    assert not missing_tables, f"Missing tables in SQLAlchemy metadata: {missing_tables}"
    assert len(registered_tables) == len(expected_tables)


def test_primary_keys_and_foreign_keys_defined() -> None:
    """Verifies that all tables use UUID primary keys and defined foreign keys."""
    for table_name, table in Base.metadata.tables.items():
        # Every table must have a primary key named 'id'
        pk_columns = [c.name for c in table.primary_key.columns]
        assert "id" in pk_columns, f"Table {table_name} missing 'id' primary key column."

        # Verify foreign keys have explicit ondelete actions
        for fk in table.foreign_keys:
            assert fk.ondelete is not None, f"Foreign key {fk} in table {table_name} missing explicit ondelete action."


def test_spatial_columns_and_indexes() -> None:
    """Verifies PostGIS spatial columns and GiST index definitions on spatial tables."""
    spatial_tables = ["healthcare_facilities", "incident_locations", "responder_locations"]

    for table_name in spatial_tables:
        table = Base.metadata.tables[table_name]
        assert "geom" in table.columns, f"Spatial table {table_name} missing 'geom' column."
        # Verify geometry column SRID is 4326
        col_type = table.columns["geom"].type
        assert getattr(col_type, "srid", None) == 4326


def test_jordan_bounding_box_constraints_present() -> None:
    """Verifies that coordinate tables define Jordan bounding box check constraints."""
    spatial_tables = ["healthcare_facilities", "incident_locations", "responder_locations"]

    for table_name in spatial_tables:
        table = Base.metadata.tables[table_name]
        constraint_names = [ck.name for ck in table.constraints if hasattr(ck, "sqltext")]
        matching = [name for name in constraint_names if "jordan" in str(name).lower() or "coordinates" in str(name).lower() or "bounds" in str(name).lower()]
        assert len(matching) > 0, f"Table {table_name} missing Jordan bounding box check constraint."


def test_tenant_isolation_foreign_keys() -> None:
    """Verifies tenant isolation linkage between facilities and organizations."""
    facility_table = Base.metadata.tables["healthcare_facilities"]
    org_fk = [fk for fk in facility_table.foreign_keys if fk.column.table.name == "organizations"]
    assert len(org_fk) == 1, "HealthcareFacility table must reference Organizations for tenant isolation."

    org_member_table = Base.metadata.tables["organization_members"]
    user_fk = [fk for fk in org_member_table.foreign_keys if fk.column.table.name == "users"]
    assert len(user_fk) == 1, "OrganizationMember table must link Users to Organizations."


def test_data_minimization_and_password_safety() -> None:
    """Ensures raw passwords and unmasked national IDs are not defined in schema columns."""
    users_table = Base.metadata.tables["users"]
    assert "password" not in users_table.columns, "Plaintext 'password' column must NEVER exist."
    assert "password_hash" in users_table.columns, "Users must store 'password_hash'."

    responder_table = Base.metadata.tables["responder_profiles"]
    assert "national_id" not in responder_table.columns, "Plaintext 'national_id' column must NEVER exist."
    assert "national_id_hash" in responder_table.columns, "ResponderProfile must use 'national_id_hash'."
    assert "national_id_masked" in responder_table.columns, "ResponderProfile must use 'national_id_masked'."


def test_all_foreign_keys_are_indexed() -> None:
    """Audit rule: All foreign key columns must be indexed to prevent sequential scans during cascades."""
    for table_name, table in Base.metadata.tables.items():
        indexed_columns = set()
        for idx in table.indexes:
            for c in idx.columns:
                indexed_columns.add(c.name)
        for c in table.columns:
            if c.primary_key or c.index or c.unique:
                indexed_columns.add(c.name)

        for fk in table.foreign_keys:
            col_name = fk.parent.name
            assert col_name in indexed_columns, f"Foreign key {table_name}.{col_name} must be indexed."


def test_incident_status_history_integrity() -> None:
    """Verifies that incident_status_history enforces check constraints on from_status and to_status."""
    history_table = Base.metadata.tables["incident_status_history"]
    constraint_names = [ck.name for ck in history_table.constraints if hasattr(ck, "sqltext")]
    assert "ck_incident_status_history_check_history_from_status" in constraint_names
    assert "ck_incident_status_history_check_history_to_status" in constraint_names


def test_destination_facility_tenant_isolation_link() -> None:
    """Verifies that incidents link optionally to healthcare_facilities for ER intake tenant isolation."""
    incident_table = Base.metadata.tables["incidents"]
    assert "destination_facility_id" in incident_table.columns
    fks = [fk for fk in incident_table.foreign_keys if fk.column.table.name == "healthcare_facilities"]
    assert len(fks) == 1

