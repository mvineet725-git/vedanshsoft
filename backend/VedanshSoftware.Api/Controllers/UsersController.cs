using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VedanshSoftware.Api.Data;
using VedanshSoftware.Api.DTOs;
using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Controllers;

/// <summary>
/// Admin only: who may sign in to the dashboard. Disabling an account or resetting its password
/// also ends its open sessions at once, because every request checks the security stamp.
/// Admins cannot disable or reset themselves, so an active admin always remains.
/// </summary>
[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = AdminRoles.Admin)]
public class UsersController : ControllerBase
{
    private readonly UserManager<AdminUser> _userManager;
    private readonly AppDbContext _db;
    private readonly ILogger<UsersController> _logger;

    public UsersController(UserManager<AdminUser> userManager, AppDbContext db, ILogger<UsersController> logger)
    {
        _userManager = userManager;
        _db = db;
        _logger = logger;
    }

    [HttpGet]
    public async Task<ActionResult<List<UserResponse>>> List(CancellationToken ct)
    {
        return await _db.Users.AsNoTracking()
            .OrderBy(u => u.Email)
            .Take(200)
            .Select(u => new UserResponse
            {
                Id = u.Id,
                Email = u.Email ?? string.Empty,
                DisplayName = u.DisplayName,
                Roles = _db.UserRoles.Where(ur => ur.UserId == u.Id)
                    .Join(_db.Roles, ur => ur.RoleId, r => r.Id, (_, r) => r.Name!)
                    .ToList(),
                CreatedAt = u.CreatedAt,
                DisabledAt = u.DisabledAt
            })
            .ToListAsync(ct);
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create([FromBody] CreateUserRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim();
        var user = new AdminUser
        {
            UserName = email,
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            EmailConfirmed = true
        };

        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        var created = await _userManager.CreateAsync(user, request.Password);
        if (!created.Succeeded)
        {
            return Problems(created, nameof(request.Password));
        }
        var inRole = await _userManager.AddToRoleAsync(user, request.Role);
        if (!inRole.Succeeded)
        {
            return Problems(inRole, nameof(request.Role));
        }
        await transaction.CommitAsync(ct);

        _logger.LogInformation("User {UserId} was created as {Role} by {AdminId}.", user.Id, request.Role, CurrentUserId);
        return Ok(new UserResponse
        {
            Id = user.Id,
            Email = email,
            DisplayName = user.DisplayName,
            Roles = [request.Role],
            CreatedAt = user.CreatedAt
        });
    }

    [HttpPost("{id}/disable")]
    public Task<IActionResult> Disable(string id) => SetDisabledAsync(id, DateTime.UtcNow);

    [HttpPost("{id}/enable")]
    public Task<IActionResult> Enable(string id) => SetDisabledAsync(id, null);

    [HttpPost("{id}/reset-password")]
    public async Task<IActionResult> ResetPassword(string id, [FromBody] ResetPasswordRequest request)
    {
        if (id == CurrentUserId)
        {
            return BadRequest(new { message = "Use Change Password for your own account." });
        }
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, token, request.NewPassword);
        if (!result.Succeeded)
        {
            return Problems(result, nameof(request.NewPassword));
        }
        // Too many wrong passwords may be why a reset was needed.
        await _userManager.SetLockoutEndDateAsync(user, null);
        await _userManager.ResetAccessFailedCountAsync(user);

        _logger.LogInformation("The password of user {UserId} was reset by {AdminId}.", id, CurrentUserId);
        return NoContent();
    }

    private async Task<IActionResult> SetDisabledAsync(string id, DateTime? disabledAt)
    {
        if (id == CurrentUserId)
        {
            return BadRequest(new { message = "You cannot disable your own account." });
        }
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        user.DisabledAt = disabledAt;
        var result = await _userManager.UpdateSecurityStampAsync(user); // saves the user too
        if (!result.Succeeded)
        {
            return Problems(result, nameof(id));
        }

        _logger.LogInformation("User {UserId} was {Action} by {AdminId}.", id, disabledAt is null ? "enabled" : "disabled", CurrentUserId);
        return NoContent();
    }

    private string? CurrentUserId => User.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)?.Value;

    private ActionResult Problems(IdentityResult result, string passwordField)
    {
        // The email is also the user name, so a repeat would otherwise be reported twice.
        foreach (var error in result.Errors.Where(e => e.Code != "DuplicateUserName"))
        {
            ModelState.AddModelError(error.Code.Contains("Email") ? "Email" : passwordField, error.Description);
        }
        return ValidationProblem(ModelState);
    }
}
