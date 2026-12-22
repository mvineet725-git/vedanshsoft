using System.ComponentModel.DataAnnotations;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.DTOs;

public class UserResponse
{
    public string Id { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? DisplayName { get; set; }
    public List<string> Roles { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    /// <summary>When the account was disabled; null while it can sign in.</summary>
    public DateTime? DisabledAt { get; set; }
}

public class CreateUserRequest
{
    [Required]
    [EmailAddress]
    [MaxLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string DisplayName { get; set; } = string.Empty;

    [Required]
    [AllowedValues(AdminRoles.Admin, AdminRoles.Staff, ErrorMessage = "The role must be Admin or Staff.")]
    public string Role { get; set; } = string.Empty;

    [Required]
    [MaxLength(128)]
    public string Password { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required]
    [MaxLength(128)]
    public string NewPassword { get; set; } = string.Empty;
}
