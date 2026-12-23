-- Runs once, when the vb-postgres volume is first created.
-- The e2e tests use their own database so they never touch development data.
CREATE DATABASE venturebridge_test OWNER venturebridge;
