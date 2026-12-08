"""Operational Reporting and Analytics API Endpoints for MED-RESCUE Jordan."""

import json
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, Header, Query, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.models.system import AuditLog
from app.permissions.rbac import (
    AuthenticatedUser,
    SystemRole,
    require_role,
)
from app.schemas.common import create_success_response
from app.services.operational_reporting_service import (
    METRIC_DEFINITIONS,
    OperationalReportingService,
)

router = APIRouter(prefix="/reports", tags=["Operational Reporting & Analytics"])


@router.get(
    "/definitions",
    response_model=dict,
    summary="Retrieve canonical operational metric definitions and baseline rules",
)
async def get_metric_definitions(
    current_user: AuthenticatedUser = Depends(
        require_role(
            SystemRole.SYSTEM_ADMIN,
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
            SystemRole.ORG_ADMIN,
        )
    ),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Returns canonical definitions, mathematical formulas, and baseline requirements."""
    correlation_id = x_correlation_id or f"def-{uuid.uuid4().hex[:8]}"
    definitions_dict = {k: v.model_dump() for k, v in METRIC_DEFINITIONS.items()}
    return create_success_response(data=definitions_dict, correlation_id=correlation_id)


@router.get(
    "/operational",
    response_model=dict,
    summary="Generate aggregated operational report with date, governorate, and multi-tenant filters",
)
async def get_operational_report(
    preset: str | None = Query(None, description="Preset interval: 24h, 7d, 30d, 90d, custom"),
    start_date: datetime | None = Query(None, description="Custom start date (ISO timestamp)"),
    end_date: datetime | None = Query(None, description="Custom end date (ISO timestamp)"),
    governorate: str | None = Query(None, description="Filter by Jordanian governorate or ALL"),
    organization_id: uuid.UUID | None = Query(
        None, description="Filter by healthcare organization ID"
    ),
    current_user: AuthenticatedUser = Depends(
        require_role(
            SystemRole.SYSTEM_ADMIN,
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
            SystemRole.ORG_ADMIN,
        )
    ),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Computes all 8 operational metrics with strict privacy aggregation and multi-tenant scoping."""
    correlation_id = x_correlation_id or f"rep-{uuid.uuid4().hex[:8]}"

    report = await OperationalReportingService.generate_operational_report(
        db=db,
        caller=current_user,
        preset=preset,
        start_date=start_date,
        end_date=end_date,
        governorate=governorate,
        organization_id=organization_id,
    )

    return create_success_response(
        data=report.model_dump(mode="json"), correlation_id=correlation_id
    )


@router.get(
    "/export",
    summary="Export authorized operational report in CSV or JSON format with immutable audit logging",
)
async def export_operational_report(
    request: Request,
    format: str = Query("csv", pattern="^(csv|json)$", description="Export format: csv or json"),
    preset: str | None = Query(None, description="Preset interval: 24h, 7d, 30d, 90d, custom"),
    start_date: datetime | None = Query(None, description="Custom start date (ISO timestamp)"),
    end_date: datetime | None = Query(None, description="Custom end date (ISO timestamp)"),
    governorate: str | None = Query(None, description="Filter by Jordanian governorate or ALL"),
    organization_id: uuid.UUID | None = Query(
        None, description="Filter by healthcare organization ID"
    ),
    current_user: AuthenticatedUser = Depends(
        require_role(
            SystemRole.SYSTEM_ADMIN,
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
            SystemRole.ORG_ADMIN,
        )
    ),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> Response:
    """Exports structured report with zero PII/PHI and records immutable audit log."""
    correlation_id = x_correlation_id or f"exp-{uuid.uuid4().hex[:8]}"
    client_ip = request.client.host if request.client else "127.0.0.1"

    report = await OperationalReportingService.generate_operational_report(
        db=db,
        caller=current_user,
        preset=preset,
        start_date=start_date,
        end_date=end_date,
        governorate=governorate,
        organization_id=organization_id,
    )

    if format == "csv":
        csv_data = await OperationalReportingService.export_report_csv(
            report=report,
            db=db,
            caller=current_user,
            ip_address=client_ip,
            correlation_id=correlation_id,
        )
        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={
                "Content-Disposition": f'attachment; filename="med_rescue_report_{report.report_id}.csv"',
                "X-Correlation-ID": correlation_id,
            },
        )

    # JSON export format
    json_data = json.dumps(report.model_dump(mode="json"), indent=2)

    # Record Audit Log for JSON export
    audit = AuditLog(
        id=uuid.uuid4(),
        actor_user_id=current_user.user_id,
        actor_role=report.generated_by_role,
        action="report:export_json",
        resource_type="operational_report",
        resource_id=report.report_id,
        correlation_id=correlation_id,
        ip_address_hash=client_ip,
        old_state=None,
        new_state={
            "report_id": report.report_id,
            "filters": report.filters_applied,
            "format": "json",
            "organization_scope": report.organization_scope,
        },
        timestamp=datetime.now(UTC),
    )
    db.add(audit)
    await db.commit()

    return Response(
        content=json_data,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="med_rescue_report_{report.report_id}.json"',
            "X-Correlation-ID": correlation_id,
        },
    )
