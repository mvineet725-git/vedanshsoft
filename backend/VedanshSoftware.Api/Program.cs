using System.Net;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.Models;
using VedanshSoftware.Api.Services;
using VedanshSoftware.Api.Services.Email;

var builder = WebApplication.CreateBuilder(args);

// ---- Database ----
// SQLite and SQL Server need separate migration sets (e.g. ASP.NET Identity's
// string keys map to TEXT in SQLite but must be a bounded nvarchar to be
// indexed in SQL Server), so each provider has its own migrations tied to its
// own DbContext type (SqlServerAppDbContext's migrations are tagged for that
// type, not the base AppDbContext). Registering AppDbContext's service type
// against the SqlServerAppDbContext implementation when that provider is
// active makes every `AppDbContext` injection site in the app resolve the
// instance whose migrations EF Core will actually find at runtime.
var databaseProvider = builder.Configuration["DatabaseProvider"] ?? "Sqlite";
var isSqlServer = string.Equals(databaseProvider, "SqlServer", StringComparison.OrdinalIgnoreCase);
if (!isSqlServer && !string.Equals(databaseProvider, "Sqlite", StringComparison.OrdinalIgnoreCase))
{
    throw new InvalidOperationException($"DatabaseProvider must be SqlServer or Sqlite, not '{databaseProvider}'.");
}
// A local SQLite file can be thrown away by the host at any restart, taking every enquiry with it.
if (!isSqlServer && builder.Environment.IsProduction())
{
    throw new InvalidOperationException("Set DatabaseProvider=SqlServer in production: SQLite is for development only.");
}
if (isSqlServer && string.IsNullOrWhiteSpace(builder.Configuration.GetConnectionString("SqlServer")))
{
    throw new InvalidOperationException("DatabaseProvider is SqlServer, but ConnectionStrings:SqlServer is not set.");
}
if (isSqlServer)
{
    builder.Services.AddDbContext<AppDbContext, SqlServerAppDbContext>(options =>
    {
        var connectionString = builder.Configuration.GetConnectionString("SqlServer");
        options.UseSqlServer(connectionString, sql => sql.MigrationsHistoryTable("__EFMigrationsHistory"));
    });
}
else
{
    builder.Services.AddDbContext<AppDbContext>(options =>
    {
        var connectionString = builder.Configuration.GetConnectionString("Sqlite") ?? "Data Source=vedansh.db";
        options.UseSqlite(connectionString);
    });
}

// ---- Identity ----
builder.Services
    .AddIdentityCore<AdminUser>(options =>
    {
        options.Password.RequiredLength = 10;
        options.Password.RequireNonAlphanumeric = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireDigit = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.User.RequireUniqueEmail = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager()
    .AddDefaultTokenProviders();

// ---- JWT Auth ----
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
var jwtSection = builder.Configuration.GetSection(JwtOptions.SectionName);
// Checked with the same settings (and defaults) that JwtTokenService signs with.
var jwt = jwtSection.Get<JwtOptions>() ?? new JwtOptions();
var jwtSecret = jwt.Secret;
if (string.IsNullOrWhiteSpace(jwtSecret))
{
    throw new InvalidOperationException(
        "Jwt:Secret is not configured. Set it via 'dotnet user-secrets set \"Jwt:Secret\" \"<value>\"' in development or the JWT__SECRET environment variable in production.");
}

// Require enough entropy that the HMAC-SHA256 signing key cannot be brute-forced
// offline; 32 raw bytes is the minimum recommended for HS256.
if (Encoding.UTF8.GetByteCount(jwtSecret) < 32)
{
    throw new InvalidOperationException(
        "Jwt:Secret is too short. Use a value of at least 32 bytes, e.g. generated via 'openssl rand -base64 48'.");
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    // Preserve the exact claim type strings we put in the token (e.g. "email") instead of
    // letting JwtSecurityTokenHandler remap them to long ClaimTypes.* URIs on read.
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwt.Issuer,
        ValidAudience = jwt.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ClockSkew = TimeSpan.FromMinutes(1)
    };
    // A token alone is not enough: the user must still exist, be enabled, and have the same password.
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var users = context.HttpContext.RequestServices.GetRequiredService<UserManager<AdminUser>>();
            var id = context.Principal!.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;
            var user = id is null ? null : await users.FindByIdAsync(id);
            if (!JwtTokenService.IsStillValid(context.Principal, user))
            {
                context.Fail("This session has ended.");
            }
        }
    };
});

builder.Services.AddAuthorization();

// ---- App services ----
builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection(EmailOptions.SectionName));
builder.Services.AddScoped<IEmailService, SmtpEmailService>();
builder.Services.AddScoped<EnquiryService>();

// Email outbox: enquiry emails are sent in the background, with retries (roadmap R-30).
builder.Services.Configure<NotificationOptions>(builder.Configuration.GetSection(NotificationOptions.SectionName));
builder.Services.AddSingleton<EnquiryNotificationSignal>();
builder.Services.AddSingleton<EnquiryNotificationWorker>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<EnquiryNotificationWorker>());

// Removes the details of old closed enquiries, once the owner has chosen a period.
builder.Services.Configure<RetentionOptions>(builder.Configuration.GetSection(RetentionOptions.SectionName));
builder.Services.AddHostedService<RetentionWorker>();

// ---- Client IP behind a proxy (roadmap R-18) ----
// Rate limits are per client IP. Behind a hosting proxy or load balancer every request
// arrives from the proxy, so the real client IP must be read from X-Forwarded-For, but
// only when the request comes from a proxy we trust; otherwise anyone could fake it.
// Configure ForwardedHeaders:KnownProxies (IPs) or ForwardedHeaders:KnownNetworks (CIDR)
// for the chosen host. With neither set, only loopback proxies are trusted (the default).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    foreach (var proxy in builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
    {
        options.KnownProxies.Add(IPAddress.Parse(proxy));
    }
    foreach (var network in builder.Configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? [])
    {
        options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));
    }
});
builder.Services.AddScoped<JwtTokenService>();

// ---- Rate limiting (spam / brute-force protection) ----
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("enquiry-submission", httpContext =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
                SegmentsPerWindow = 5,
                QueueLimit = 0
            }));

    options.AddPolicy("auth-login", httpContext =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(15),
                SegmentsPerWindow = 3,
                QueueLimit = 0
            }));

    options.AddPolicy("enquiry-confirmation-lookup", httpContext =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(10),
                SegmentsPerWindow = 5,
                QueueLimit = 0
            }));
});

// ---- CORS ----
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("Default", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "Vedansh Software Services API",
        Version = "v1",
        Description = "Public inquiry submission and admin inquiry-management API."
    });

    options.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Description = "Enter: Bearer {token}"
    });

    options.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// ---- Migrate + seed database ----
// By default at startup. To update the database as a separate deploy step instead (needed when
// more than one copy of the API runs), set Database:MigrateOnStartup=false and run
// "dotnet VedanshSoftware.Api.dll --migrate" once before the new version starts.
var migrateOnly = args.Contains("--migrate");
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (migrateOnly || app.Configuration.GetValue("Database:MigrateOnStartup", true))
    {
        db.Database.Migrate();
    }
    await AdminSeeder.SeedAsync(scope.ServiceProvider);
}
if (migrateOnly)
{
    app.Logger.LogInformation("The database is up to date.");
    return;
}

// First, so every later step (HTTPS redirect, rate limits, logs) sees the real client.
app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
}

app.UseHttpsRedirection();

app.UseCors("Default");

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()";
    // This API never serves HTML to browsers in production (JSON only), so the
    // policy is maximally restrictive. Skipped in Development so Swagger UI
    // (served from this same app) keeps working.
    if (!app.Environment.IsDevelopment())
    {
        context.Response.Headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
    }
    await next();
});

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Healthy only when the database answers, so an uptime monitor catches a broken database too.
app.MapGet("/api/health", async (AppDbContext db, CancellationToken ct) =>
    {
        var databaseOk = await db.Database.CanConnectAsync(ct);
        return databaseOk
            ? Results.Ok(new { status = "healthy", timestampUtc = DateTime.UtcNow })
            : Results.Json(new { status = "unhealthy", timestampUtc = DateTime.UtcNow }, statusCode: StatusCodes.Status503ServiceUnavailable);
    })
    .AllowAnonymous();

app.Run();

public partial class Program { }
