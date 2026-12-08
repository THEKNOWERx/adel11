# MED-RESCUE API Standards & Conventions

## 1. RESTful Endpoints & URI Structure

All public API endpoints are versioned with `/api/v1/`:

- Resources are plural nouns: `/api/v1/facilities`, `/api/v1/responders`
- Proximity queries use spatial query parameters:
  `GET /api/v1/facilities/nearest?latitude=31.95&longitude=35.91&radius_km=10&facility_type=emergency_hospital`

## 2. Standardized Response Envelope

All API endpoints must return the standardized `ApiResponseEnvelope`:

```json
{
  "success": true,
  "data": {
    "status": "healthy"
  },
  "error": null,
  "timestamp": "2026-11-18T14:00:00.000Z",
  "correlationId": "req-987654321"
}
```

In case of error:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "OUT_OF_BOUNDS",
    "message": "Coordinates provided are outside the Hashemite Kingdom of Jordan borders",
    "details": {
      "latitude": 45.12,
      "longitude": 12.34
    }
  },
  "timestamp": "2026-11-18T14:00:00.000Z",
  "correlationId": "req-987654321"
}
```

## 3. Headers & Localization

- `Accept-Language`: `ar` (default) or `en`. Controls localization of error messages and guidance text.
- `X-Correlation-ID`: Trace identifier propagated across backend micro-components.
- `Authorization`: `Bearer <jwt_token>` for authenticated endpoints.
