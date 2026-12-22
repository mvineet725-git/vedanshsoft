using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Services;

public class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "VedanshSoftwareServices";
    public string Audience { get; set; } = "VedanshSoftwareServicesAdmin";
    public int ExpiryMinutes { get; set; } = 60;
}

public class JwtTokenService
{
    private const string StampClaim = "stamp";

    private readonly JwtOptions _options;

    public JwtTokenService(IOptions<JwtOptions> options)
    {
        _options = options.Value;
    }

    public (string Token, DateTime ExpiresAt) GenerateToken(AdminUser user, IList<string> roles)
    {
        var expiresAt = DateTime.UtcNow.AddMinutes(_options.ExpiryMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new("displayName", user.DisplayName ?? user.Email ?? string.Empty),
            new(StampClaim, StampOf(user))
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    /// <summary>
    /// False once the user is disabled or their password changed after the token was issued
    /// (both change the security stamp), so old sessions stop working at once.
    /// </summary>
    public static bool IsStillValid(ClaimsPrincipal principal, AdminUser? user) =>
        user is { DisabledAt: null } && principal.FindFirst(StampClaim)?.Value == StampOf(user);

    // A hash, because the stamp itself is used to make password reset codes and must stay secret.
    private static string StampOf(AdminUser user) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(user.SecurityStamp ?? string.Empty)));
}
