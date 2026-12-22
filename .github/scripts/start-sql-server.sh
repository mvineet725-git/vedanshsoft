#!/usr/bin/env bash
# Starts a throwaway SQL Server for the tests of this CI run and puts its address in TEST_SQLSERVER.
# Usage: start-sql-server.sh <database name>
set -euo pipefail

password="Ci1-$(openssl rand -hex 16)"
echo "::add-mask::$password"
docker run -d --name sql -p 1433:1433 -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="$password" mcr.microsoft.com/mssql/server:2022-latest
for _ in $(seq 60); do
  if docker exec sql /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$password" -Q "SELECT 1" >/dev/null 2>&1; then
    printf 'TEST_SQLSERVER=Server=localhost,1433;Database=%s;User Id=sa;Password=%s;TrustServerCertificate=True\n' "$1" "$password" >> "$GITHUB_ENV"
    exit 0
  fi
  sleep 2
done
docker logs --tail 50 sql
exit 1
