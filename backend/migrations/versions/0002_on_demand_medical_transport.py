"""On-demand medical transport: service type, drop-off, fare, rating and vehicle fields.

Revision ID: 0002_on_demand_transport
Revises: 0001_initial_schema
Create Date: 2026-12-08 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_on_demand_transport"
down_revision: str | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "incidents",
        sa.Column(
            "service_type",
            sa.String(30),
            server_default="EMERGENCY_AMBULANCE",
            nullable=False,
        ),
    )
    op.add_column("incidents", sa.Column("dropoff_latitude", sa.Numeric(10, 7), nullable=True))
    op.add_column("incidents", sa.Column("dropoff_longitude", sa.Numeric(10, 7), nullable=True))
    op.add_column("incidents", sa.Column("dropoff_label", sa.String(255), nullable=True))
    op.add_column(
        "incidents", sa.Column("scheduled_for", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("incidents", sa.Column("trip_distance_km", sa.Numeric(7, 2), nullable=True))
    op.add_column("incidents", sa.Column("estimated_fare_jod", sa.Numeric(8, 2), nullable=True))
    op.add_column("incidents", sa.Column("final_fare_jod", sa.Numeric(8, 2), nullable=True))
    op.add_column(
        "incidents",
        sa.Column("payment_method", sa.String(20), server_default="CASH", nullable=False),
    )
    op.add_column("incidents", sa.Column("citizen_rating", sa.Integer(), nullable=True))
    op.add_column("incidents", sa.Column("citizen_rating_comment", sa.String(500), nullable=True))
    op.create_index("ix_incidents_service_type", "incidents", ["service_type"])
    op.create_check_constraint(
        "check_incident_service_type",
        "incidents",
        "service_type IN ('EMERGENCY_AMBULANCE', 'PATIENT_TRANSPORT')",
    )
    op.create_check_constraint(
        "check_incident_payment_method", "incidents", "payment_method IN ('CASH')"
    )
    op.create_check_constraint(
        "check_incident_citizen_rating",
        "incidents",
        "citizen_rating IS NULL OR (citizen_rating >= 1 AND citizen_rating <= 5)",
    )

    op.add_column("responder_profiles", sa.Column("vehicle_type", sa.String(30), nullable=True))
    op.add_column("responder_profiles", sa.Column("vehicle_plate", sa.String(20), nullable=True))
    op.create_check_constraint(
        "check_responder_vehicle_type",
        "responder_profiles",
        "vehicle_type IS NULL OR vehicle_type IN "
        "('ALS_AMBULANCE', 'BLS_AMBULANCE', 'PATIENT_TRANSPORT_VAN')",
    )


def downgrade() -> None:
    op.drop_constraint("check_responder_vehicle_type", "responder_profiles", type_="check")
    op.drop_column("responder_profiles", "vehicle_plate")
    op.drop_column("responder_profiles", "vehicle_type")

    op.drop_constraint("check_incident_citizen_rating", "incidents", type_="check")
    op.drop_constraint("check_incident_payment_method", "incidents", type_="check")
    op.drop_constraint("check_incident_service_type", "incidents", type_="check")
    op.drop_index("ix_incidents_service_type", table_name="incidents")
    for column in (
        "citizen_rating_comment",
        "citizen_rating",
        "payment_method",
        "final_fare_jod",
        "estimated_fare_jod",
        "trip_distance_km",
        "scheduled_for",
        "dropoff_label",
        "dropoff_longitude",
        "dropoff_latitude",
        "service_type",
    ):
        op.drop_column("incidents", column)
