-- Initialize PostGIS Extension for MED-RESCUE Geospatial Queries
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Verification notice in PostgreSQL logs
DO $$
BEGIN
    RAISE NOTICE 'MED-RESCUE PostGIS and UUID extensions initialized successfully.';
END $$;
