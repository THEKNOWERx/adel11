# MED-RESCUE Code & Architecture Conventions

To maintain strict code quality, security consistency, and maintainability across multilingual, full-stack systems, all engineers must observe these conventions.

---

## 1. Directory & File Naming Conventions

| Artifact              | Convention             | Example                                        |
| :-------------------- | :--------------------- | :--------------------------------------------- |
| **Monorepo Packages** | `kebab-case`           | `packages/shared-types`, `apps/citizen-mobile` |
| **TypeScript Files**  | `kebab-case.ts`        | `facility-service.ts`, `geo-bounds.ts`         |
| **React Components**  | `PascalCase.tsx`       | `EmergencyButton.tsx`, `HospitalCard.tsx`      |
| **Python Modules**    | `snake_case.py`        | `health_check.py`, `database_session.py`       |
| **Database Tables**   | `snake_case` (plural)  | `healthcare_facilities`, `responder_profiles`  |
| **Database Columns**  | `snake_case`           | `created_at`, `governorate_code`, `geom`       |
| **Environment Keys**  | `SCREAMING_SNAKE_CASE` | `DATABASE_URL`, `EMERGENCY_DISPATCH_MODE`      |

---

## 2. TypeScript / JavaScript Standards

- **Strict Mode**: Mandatory across all packages (`"strict": true` in `tsconfig.base.json`). No `any` types permitted; use `unknown` with type guards.
- **Interfaces vs Types**: Use `interface` for public contracts and extensible object shapes; use `type` for unions, primitives, and mapped types.
- **Naming**:
  - Types & Interfaces: `PascalCase` (`Coordinates`, `FacilityType`).
  - Functions & Variables: `camelCase` (`isWithinJordanBounds`, `authToken`).
  - Constants: `SCREAMING_SNAKE_CASE` or `as const` objects (`JORDAN_GEO_BOUNDS`).
  - Enums: Prefer string union types over TypeScript numeric `enum`s to avoid runtime overhead and serialization ambiguity.

---

## 3. Python / FastAPI Standards

- **PEP 8 Compliance**: Enforced via Ruff (`line-length = 100`).
- **Typing**: Python 3.12+ syntax (`list[str]`, `dict[str, Any]`, `X | None`).
- **Strict Typing**: Mypy strict mode enabled. All functions must define explicit parameter and return type hints.
- **Async First**: Use `async def` for I/O bound database and HTTP operations.
- **Data Validation**: Use Pydantic v2 `BaseModel` with strict field constraints.
- **Error Handling**: Never return unhandled 500 stack traces; wrap exceptions in standard `ApiResponseEnvelope`.

---

## 4. Internationalization & Localization (i18n)

- **Default Locale**: Arabic (`ar-JO`) for citizen applications.
- **Secondary Locale**: English (`en-US`).
- **Text Alignment**: Support bidirectional layout (`dir="rtl"` for Arabic, `dir="ltr"` for English).
- **Hardcoded Strings**: No raw user-facing text strings in component code. All text must utilize localization resource keys.
