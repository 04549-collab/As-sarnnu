-- Initial database setup for Arsenic Monitor
-- This runs automatically when PostgreSQL container starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create database user if not exists (for Supabase compatibility)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'arsenic_user') THEN
        CREATE ROLE arsenic_user WITH LOGIN PASSWORD 'arsenic_password';
    END IF;
END
$$;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE arsenic_monitor TO arsenic_user;
GRANT ALL ON SCHEMA public TO arsenic_user;

-- Set default privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO arsenic_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO arsenic_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO arsenic_user;

-- Create indexes for better performance (will be created by Django migrations)
-- This is just for reference

-- Note: Django migrations will create all tables
-- Run: python manage.py migrate