"""Operational Reporting and Analytics Schemas for MED-RESCUE Jordan.

Strictly enforces:
- All 8 operational metric groups.
- No invented statistics (formulas and mathematical distributions only).
- Disclaimers on response time / resolution intervals requiring validated baselines.
- Zero PII/PHI leakage (aggregated statistical outputs only).
- Jordan governorate and date filters.
"""

import uuid
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class ReportDatePreset(str, Enum):
    """Preset operational reporting intervals."""

    LAST_24_HOURS = "24h"
    LAST_7_DAYS = "7d"
    LAST_30_DAYS = "30d"
    LAST_90_DAYS = "90d"
    CUSTOM = "custom"


class MetricDefinition(BaseModel):
    """Formal metric definition, mathematical calculation method, and baseline requirements."""

    model_config = ConfigDict(frozen=True)

    metric_key: str
    title_ar: str
    title_en: str
    formula: str
    unit: str
    data_source: str
    clinical_and_operational_significance: str
    baseline_validation_requirement: str


class IncidentVolumeMetric(BaseModel):
    """Metric 1: Incident Volume statistics over time."""

    model_config = ConfigDict(from_attributes=True)

    total_incidents: int = Field(
        ..., description="Total emergency calls recorded within the window."
    )
    daily_volume: list[dict[str, int | str]] = Field(
        ..., description="Daily volume aggregation [{'date': YYYY-MM-DD, 'count': N}]."
    )
    hourly_distribution: list[dict[str, int]] = Field(
        ..., description="Hourly volume distribution [{'hour': 0-23, 'count': N}]."
    )
    peak_volume_period: dict[str, str | int] = Field(
        ..., description="Peak operational period identified."
    )


class IncidentCategoryMetric(BaseModel):
    """Metric 2: Incident Medical Categories & ESI Severity."""

    model_config = ConfigDict(from_attributes=True)

    category_counts: dict[str, int] = Field(..., description="Incident count per medical category.")
    category_percentages: dict[str, float] = Field(
        ..., description="Incident percentage per category."
    )
    severity_distribution: dict[str, int] = Field(
        ..., description="Emergency Severity Index distribution (ESI 1-5)."
    )
    severity_by_category: dict[str, dict[str, int]] = Field(
        ..., description="ESI breakdown matrix within each medical category."
    )


class GeographicDistributionMetric(BaseModel):
    """Metric 3: Geographic Distribution across Jordanian Governorates."""

    model_config = ConfigDict(from_attributes=True)

    governorate_counts: dict[str, int] = Field(
        ..., description="Incident count per Jordanian governorate."
    )
    governorate_percentages: dict[str, float] = Field(
        ..., description="Percentage of total incidents per governorate."
    )
    geofence_bounded_count: int = Field(
        ..., description="Count of coordinates strictly within Jordan borders."
    )
    geofence_compliance_rate: float = Field(
        ..., description="Percentage compliant with Jordan territorial boundaries."
    )


class IncidentStatusMetric(BaseModel):
    """Metric 4: Incident Status Lifecycle Distribution."""

    model_config = ConfigDict(from_attributes=True)

    status_counts: dict[str, int] = Field(..., description="Counts across the 12 lifecycle states.")
    status_percentages: dict[str, float] = Field(
        ..., description="Percentage distribution across states."
    )
    triage_progression_rate: float = Field(
        ..., description="Percentage of incidents advanced beyond SUBMITTED state."
    )


class AssignmentStatisticsMetric(BaseModel):
    """Metric 5: Dispatcher & Proximity Assignment Statistics."""

    model_config = ConfigDict(from_attributes=True)

    total_assignments_offered: int = Field(
        ..., description="Total proximity/manual offers dispatched."
    )
    accepted_assignments: int = Field(..., description="Offers accepted by responders.")
    declined_assignments: int = Field(..., description="Offers explicitly declined.")
    timed_out_assignments: int = Field(..., description="Offers timed out without response.")
    acceptance_rate: float = Field(..., description="Percentage of offered assignments accepted.")
    unassigned_incidents_count: int = Field(
        ..., description="Active incidents currently without assigned responder."
    )
    unassigned_rate: float = Field(..., description="Percentage of active incidents unassigned.")
    average_time_to_first_offer_seconds: float | None = Field(
        None, description="Average seconds from report to first offer."
    )
    average_time_to_acceptance_seconds: float | None = Field(
        None, description="Average seconds from offer to responder acceptance."
    )
    assignments_by_organization: dict[str, int] = Field(
        ..., description="Assignments handled by each partner organization."
    )


class CompletionRateMetric(BaseModel):
    """Metric 6: Incident Resolution and Closure Statistics."""

    model_config = ConfigDict(from_attributes=True)

    completed_count: int = Field(..., description="Incidents resolved and completed.")
    cancelled_count: int = Field(..., description="Incidents cancelled prior to completion.")
    rejected_count: int = Field(
        ..., description="Incidents rejected during clinical/operational triage."
    )
    in_progress_count: int = Field(..., description="Incidents currently active in the field.")
    completion_rate: float = Field(..., description="Resolved / Total Closed Incidents * 100.")
    cancellation_rate: float = Field(..., description="Cancelled / Total Incidents * 100.")
    rejection_rate: float = Field(..., description="Rejected / Total Incidents * 100.")
    cancellation_reasons_breakdown: dict[str, int] = Field(
        ..., description="Categorization of cancellation reasons."
    )
    mean_resolution_duration_minutes: float | None = Field(
        None, description="Average minutes from creation to resolution."
    )
    median_resolution_duration_minutes: float | None = Field(
        None, description="Median minutes from creation to resolution."
    )
    baseline_disclaimer: str = Field(
        default="Notice: Historical comparisons require an authorized pre-implementation baseline. Duration metrics reflect timestamp differences and do not assert unverified performance gains.",
        description="Mandatory baseline governance disclaimer.",
    )


class DataFreshnessMetric(BaseModel):
    """Metric 7: Telemetry Signal Freshness & GPS Precision."""

    model_config = ConfigDict(from_attributes=True)

    total_telemetry_points: int = Field(..., description="Total location pings recorded.")
    live_signals_count: int = Field(..., description="Pings with latency <= 15 seconds.")
    stale_signals_count: int = Field(..., description="Pings with latency between 15s and 300s.")
    offline_signals_count: int = Field(..., description="Responders off duty or silent > 300s.")
    telemetry_freshness_rate: float = Field(
        ..., description="Percentage of telemetry pings delivered within <= 15s."
    )
    gps_precision_sla_compliance_rate: float = Field(
        ..., description="Percentage of coordinates meeting <= 100m accuracy."
    )
    pdpl_retention_purge_compliance_rate: float = Field(
        ..., description="Percentage compliance with 24-hour statutory purge."
    )


class SystemDeliveryFailureMetric(BaseModel):
    """Metric 8: System Delivery Failures & Technical Error Rates."""

    model_config = ConfigDict(from_attributes=True)

    total_delivery_failures: int = Field(
        ..., description="Sum of technical and operational delivery failures."
    )
    dispatch_notification_failures: int = Field(
        ..., description="FCM / APNs push dispatch delivery timeouts."
    )
    out_of_bounds_geocoord_rejections: int = Field(
        ..., description="Coordinate payloads rejected outside Jordan bounds (422)."
    )
    expired_duty_tracking_rejections: int = Field(
        ..., description="Location updates rejected for expired/terminated duty sessions."
    )
    stale_coordinate_rejections: int = Field(
        ..., description="Locations rejected with clock skew > 300s."
    )
    concurrency_collision_errors: int = Field(
        ..., description="Optimistic locking collisions on dispatch assignment (409)."
    )
    auth_rate_limit_events: int = Field(
        ..., description="OTP brute force mitigations and throttled requests."
    )
    failure_rate_percentage: float = Field(
        ..., description="Total failures as percentage of total system transactions."
    )


class OperationalReportResponse(BaseModel):
    """Comprehensive, fully aggregated operational report envelope."""

    model_config = ConfigDict(from_attributes=True)

    report_id: str = Field(..., description="Unique immutable report generation identifier.")
    generated_at: datetime = Field(..., description="Report generation timestamp in UTC.")
    generated_by_user_id: uuid.UUID = Field(..., description="Actor user ID requesting report.")
    generated_by_role: str = Field(..., description="RBAC role under which report was authorized.")
    organization_scope: str = Field(
        ..., description="Target organization scope (All or specific Org ID)."
    )
    filters_applied: dict[str, str | None] = Field(
        ..., description="Summary of applied date, governorate, and org filters."
    )
    privacy_compliance: dict[str, bool | str] = Field(
        default_factory=lambda: dict[str, bool | str](
            {
                "pii_redacted": True,
                "phi_redacted": True,
                "aggregated_only": True,
                "statutory_law": "Jordan Personal Data Protection Law (PDPL) 2023",
            }
        ),
        description="Formal privacy and sensitive data protection attestation.",
    )
    metric_definitions: dict[str, MetricDefinition] = Field(
        ..., description="Definitions and formulas for every included metric."
    )
    incident_volume: IncidentVolumeMetric
    incident_categories: IncidentCategoryMetric
    geographic_distribution: GeographicDistributionMetric
    incident_status_distribution: IncidentStatusMetric
    assignment_statistics: AssignmentStatisticsMetric
    completion_rates: CompletionRateMetric
    data_freshness: DataFreshnessMetric
    system_delivery_failures: SystemDeliveryFailureMetric
