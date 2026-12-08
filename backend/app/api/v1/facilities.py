"""Healthcare Facility Discovery and Geospatial API Routes."""

import uuid

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import AuthenticatedUser, SystemRole, require_role
from app.schemas.common import ApiResponseEnvelope
from app.schemas.facilities import (
    ApproveStagingRecordRequest,
    FacilityCategorySummary,
    FacilityImportBatchResponse,
    FacilityImportRequest,
    FacilityStagingRecordResponse,
    HealthcareFacilityDetail,
    HealthcareFacilitySummary,
    RejectStagingRecordRequest,
)
from app.services.facility_service import FacilityService
from app.services.ingestion_service import FacilityIngestionService

router = APIRouter(prefix="/facilities", tags=["Healthcare Facilities & Map"])


@router.get(
    "/categories",
    response_model=ApiResponseEnvelope[list[FacilityCategorySummary]],
    summary="Get standard healthcare facility categories and counts",
    status_code=status.HTTP_200_OK,
)
async def get_facility_categories(
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[FacilityCategorySummary]]:
    """Returns official healthcare facility category taxonomy and metrics."""
    correlation_id = getattr(request.state, "correlation_id", "fac-cat")
    categories = await FacilityService.get_categories(db=db)

    return ApiResponseEnvelope(
        success=True,
        data=categories,
        correlationId=correlation_id,
    )


@router.get(
    "/nearby",
    response_model=ApiResponseEnvelope[list[HealthcareFacilitySummary]],
    summary="Geospatial radius search for nearest accredited medical facilities",
    status_code=status.HTTP_200_OK,
)
async def get_nearby_facilities(
    request: Request,
    lat: float = Query(..., ge=29.18, le=33.38, description="WGS84 Latitude within Jordan"),
    lng: float = Query(..., ge=34.95, le=39.30, description="WGS84 Longitude within Jordan"),
    radius_km: float = Query(
        default=15.0, ge=0.5, le=100.0, description="Search radius in kilometers"
    ),
    type: str | None = Query(default=None, description="Facility category filter"),
    emergency_only: bool = Query(default=False, description="Filter only facilities with 24/7 ER"),
    limit: int = Query(default=20, ge=1, le=50, description="Maximum returned results"),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[HealthcareFacilitySummary]]:
    """Performs spherical geospatial radius calculation around citizen's coordinates."""
    correlation_id = getattr(request.state, "correlation_id", "fac-near")
    nearby = await FacilityService.get_nearby_facilities(
        latitude=lat,
        longitude=lng,
        radius_km=radius_km,
        facility_type=type,
        emergency_only=emergency_only,
        limit=limit,
        db=db,
    )

    return ApiResponseEnvelope(
        success=True,
        data=nearby,
        correlationId=correlation_id,
    )


@router.get(
    "/search",
    response_model=ApiResponseEnvelope[list[HealthcareFacilitySummary]],
    summary="Bilingual fuzzy text search for medical facilities and pharmacies",
    status_code=status.HTTP_200_OK,
)
async def search_facilities(
    request: Request,
    q: str = Query(
        ..., min_length=2, max_length=100, description="Search term in Arabic or English"
    ),
    governorate: str | None = Query(default=None, description="Administrative governorate filter"),
    type: str | None = Query(default=None, description="Facility type code"),
    limit: int = Query(default=30, ge=1, le=50),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[HealthcareFacilitySummary]]:
    """Searches facilities across normalized Arabic and English names, districts, and streets."""
    correlation_id = getattr(request.state, "correlation_id", "fac-srch")
    results = await FacilityService.search_facilities(
        query=q,
        governorate=governorate,
        facility_type=type,
        limit=limit,
        db=db,
    )

    return ApiResponseEnvelope(
        success=True,
        data=results,
        correlationId=correlation_id,
    )


@router.post(
    "/ingest",
    response_model=ApiResponseEnvelope[FacilityImportBatchResponse],
    summary="Ingest medical facility dataset (CSV or GeoJSON) into controlled staging",
    status_code=status.HTTP_201_CREATED,
)
async def ingest_facility_dataset(
    payload: FacilityImportRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[FacilityImportBatchResponse]:
    """Protected Ingestion: Parses CSV/GeoJSON, strictly validates Jordan bounding box & categories,
    and writes unverified records into staging table pending review.
    """
    correlation_id = getattr(request.state, "correlation_id", "fac-ingest")
    if payload.file_format.upper() == "CSV":
        records = FacilityIngestionService.parse_csv(payload.content)
    else:
        records = FacilityIngestionService.parse_geojson(payload.content)

    batch = await FacilityIngestionService.process_import(
        raw_records=records,
        source_name=payload.source_name,
        source_license=payload.source_license,
        file_format=payload.file_format,
        imported_by_user_id=current_user.user_id,
        db=db,
    )

    return ApiResponseEnvelope(
        success=True,
        data=FacilityImportBatchResponse.model_validate(batch),
        correlationId=correlation_id,
    )


@router.get(
    "/ingest/batches",
    response_model=ApiResponseEnvelope[list[FacilityImportBatchResponse]],
    summary="List controlled dataset import batches and audit status",
    status_code=status.HTTP_200_OK,
)
async def list_import_batches(
    request: Request,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[FacilityImportBatchResponse]]:
    """Administrative retrieval of dataset ingestion batches."""
    correlation_id = getattr(request.state, "correlation_id", "fac-batches")
    batches = await FacilityIngestionService.get_batches(limit=limit, offset=offset, db=db)
    return ApiResponseEnvelope(
        success=True,
        data=[FacilityImportBatchResponse.model_validate(b) for b in batches],
        correlationId=correlation_id,
    )


@router.get(
    "/ingest/batches/{batch_id}/records",
    response_model=ApiResponseEnvelope[list[FacilityStagingRecordResponse]],
    summary="List staged facilities within an import batch for human review",
    status_code=status.HTTP_200_OK,
)
async def list_staging_records(
    batch_id: uuid.UUID,
    request: Request,
    review_status: str | None = Query(default=None, description="Filter by review status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[FacilityStagingRecordResponse]]:
    """Lists staged candidate records awaiting human administrative / clinical review."""
    correlation_id = getattr(request.state, "correlation_id", "fac-staging")
    records = await FacilityIngestionService.get_staging_records(
        batch_id=batch_id,
        review_status=review_status,
        limit=limit,
        offset=offset,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=[FacilityStagingRecordResponse.model_validate(r) for r in records],
        correlationId=correlation_id,
    )


@router.post(
    "/ingest/records/{staging_id}/approve",
    response_model=ApiResponseEnvelope[HealthcareFacilityDetail],
    summary="Approve staged record: Promotes to live facility and logs change history",
    status_code=status.HTTP_200_OK,
)
async def approve_staging_record(
    staging_id: uuid.UUID,
    payload: ApproveStagingRecordRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[HealthcareFacilityDetail]:
    """Human Review Approval: Marks record verified, creates live facility, and logs audit changelog."""
    correlation_id = getattr(request.state, "correlation_id", "fac-appr")
    facility = await FacilityIngestionService.approve_staging_record(
        staging_id=staging_id,
        reviewer_user_id=current_user.user_id,
        notes=payload.notes,
        db=db,
    )
    detail = await FacilityService.get_facility_by_id(facility.id, db=db)
    return ApiResponseEnvelope(
        success=True,
        data=detail,
        correlationId=correlation_id,
    )


@router.post(
    "/ingest/records/{staging_id}/reject",
    response_model=ApiResponseEnvelope[FacilityStagingRecordResponse],
    summary="Reject staged record with audit rationale",
    status_code=status.HTTP_200_OK,
)
async def reject_staging_record(
    staging_id: uuid.UUID,
    payload: RejectStagingRecordRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[FacilityStagingRecordResponse]:
    """Human Review Rejection: Explicitly rejects invalid or unauthorized records."""
    correlation_id = getattr(request.state, "correlation_id", "fac-rej")
    staging = await FacilityIngestionService.reject_staging_record(
        staging_id=staging_id,
        reviewer_user_id=current_user.user_id,
        reason=payload.reason,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=FacilityStagingRecordResponse.model_validate(staging),
        correlationId=correlation_id,
    )


@router.get(
    "",
    response_model=ApiResponseEnvelope[list[HealthcareFacilitySummary]],
    summary="List healthcare facilities with administrative filters",
    status_code=status.HTTP_200_OK,
)
async def list_facilities(
    request: Request,
    governorate: str | None = Query(default=None, description="Jordanian governorate"),
    type: str | None = Query(default=None, description="Facility type"),
    has_er: bool | None = Query(default=None, description="Has emergency department"),
    is_24_7: bool | None = Query(default=None, description="Open 24 hours"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[HealthcareFacilitySummary]]:
    """Lists healthcare facilities with pagination and metadata indicators."""
    correlation_id = getattr(request.state, "correlation_id", "fac-list")
    facilities = await FacilityService.get_facilities(
        governorate=governorate,
        facility_type=type,
        has_emergency_room=has_er,
        is_24_7=is_24_7,
        limit=limit,
        offset=offset,
        db=db,
    )

    return ApiResponseEnvelope(
        success=True,
        data=facilities,
        correlationId=correlation_id,
    )


@router.get(
    "/{facility_id}",
    response_model=ApiResponseEnvelope[HealthcareFacilityDetail],
    summary="Get verified facility details, operating hours, and clinical capabilities",
    status_code=status.HTTP_200_OK,
)
async def get_facility_detail(
    facility_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[HealthcareFacilityDetail]:
    """Retrieves complete clinical capabilities, weekly schedule, and direct phone lines."""
    correlation_id = getattr(request.state, "correlation_id", "fac-dtl")
    detail = await FacilityService.get_facility_by_id(facility_id, db=db)

    return ApiResponseEnvelope(
        success=True,
        data=detail,
        correlationId=correlation_id,
    )
