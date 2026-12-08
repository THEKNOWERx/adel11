"""API v1 router aggregations."""

from fastapi import APIRouter

from app.api.v1.admin import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.facilities import router as facilities_router
from app.api.v1.first_aid import router as first_aid_router
from app.api.v1.incidents import router as incidents_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.organizations import router as organizations_router
from app.api.v1.privacy import router as privacy_router
from app.api.v1.reports import router as reports_router
from app.api.v1.responder import router as responder_router
from app.api.v1.rides import router as rides_router

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(auth_router)
api_v1_router.include_router(facilities_router)
api_v1_router.include_router(first_aid_router)
api_v1_router.include_router(responder_router)
api_v1_router.include_router(organizations_router)
api_v1_router.include_router(incidents_router)
api_v1_router.include_router(rides_router)
api_v1_router.include_router(reports_router)
api_v1_router.include_router(notifications_router)
api_v1_router.include_router(privacy_router)
api_v1_router.include_router(admin_router)
