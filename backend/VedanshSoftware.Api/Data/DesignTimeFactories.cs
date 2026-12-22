using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace VedanshSoftware.Api.Data;

// Used only by the "dotnet ef" command, never by the running app. There is one factory for each
// database, so "--context" picks the right one: AppDbContext makes SQLite migrations and
// SqlServerAppDbContext makes SQL Server migrations (see docs/DATABASE.md). No server is contacted
// to create a migration; pass --connection to commands that need a real database.

public class SqliteAppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseSqlite("Data Source=design-time-only.db").Options);
}

public class SqlServerAppDbContextFactory : IDesignTimeDbContextFactory<SqlServerAppDbContext>
{
    public SqlServerAppDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<SqlServerAppDbContext>()
            .UseSqlServer("Server=localhost;Database=DesignTimeOnly;TrustServerCertificate=True;")
            .Options);
}
