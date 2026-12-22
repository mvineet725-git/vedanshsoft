using System.ComponentModel.DataAnnotations;

namespace VedanshSoftware.Api.Common;

/// <summary>
/// Accepts Indian mobile numbers (10 digits starting 6-9, optionally with 0, 91 or +91 in front)
/// and international numbers (+ followed by 8-15 digits), with or without spaces and hyphens.
/// </summary>
public class PhoneValidationAttribute : ValidationAttribute
{
    protected override ValidationResult? IsValid(object? value, ValidationContext validationContext)
    {
        if (value is not string raw || string.IsNullOrWhiteSpace(raw))
        {
            return new ValidationResult("Mobile number is required.");
        }

        return PhoneNumber.IsValid(raw)
            ? ValidationResult.Success
            : new ValidationResult("Enter a valid 10-digit Indian mobile number or a valid international number with country code.");
    }
}
