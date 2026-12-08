# MED-RESCUE Backend Services

High-performance, async backend API built with FastAPI, SQLAlchemy 2.0, Pydantic v2, and PostgreSQL + PostGIS.

## Architecture

- **Web Framework**: FastAPI (asynchronous, OpenAPI 3.1 automatic documentation)
- **Validation**: Pydantic v2 & Pydantic Settings
- **ORM & Migrations**: SQLAlchemy 2.0 & Alembic
- **Spatial Queries**: PostGIS via GeoAlchemy2 / Shapely for proximity indexing of Jordanian medical centers
- **Testing & Quality**: Pytest, Ruff (linting + formatting), Mypy (strict mode)

## Local Development Setup

```bash
# Create and activate Python virtual environment
python -m venv .venv
source .venv/bin/activate  # Or on Windows: .\.venv\Scripts\Activate.ps1

# Install development dependencies
pip install -r requirements-dev.txt

# Copy environment variables
cp .env.example .env

# Run database migrations
alembic upgrade head

# Run local development server
uvicorn app.main:app --reload --port 8000
```

## Running Quality Checks

```bash
# Linting & Formatting
ruff check .
ruff format --check .

# Type Checking
mypy app

# Test Suite
pytest
```
