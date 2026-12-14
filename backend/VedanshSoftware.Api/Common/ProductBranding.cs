using VedanshSoftware.Api.Models;

namespace VedanshSoftware.Api.Common;

/// <summary>
/// Customer-facing product names. The ProductInterest enum names and values are stored
/// in the database and used by the API contract, so they stay as they are; only the
/// text shown to people (emails) uses the brand names. Keep in step with
/// frontend/src/lib/products.ts and PRODUCT_BRANDING_GUIDELINES.md.
/// </summary>
public static class ProductBranding
{
    public const string CompanyName = "Vedansh Software Services";

    /// <summary>Short name, e.g. "SocietySphere".</summary>
    public static string BrandName(this ProductInterest product) => product switch
    {
        ProductInterest.SocietyManagementSoftware => "SocietySphere",
        ProductInterest.EducationManagementSoftware => "EducationSphere",
        ProductInterest.CustomSoftwareDevelopment => "Custom Software Development",
        ProductInterest.OtherEnquiry => "General Enquiry",
        _ => product.ToString(),
    };

    /// <summary>Name with category, e.g. "SocietySphere (Society Management System)".</summary>
    public static string DisplayName(this ProductInterest product) => product switch
    {
        ProductInterest.SocietyManagementSoftware => "SocietySphere (Society Management System)",
        ProductInterest.EducationManagementSoftware => "EducationSphere (Education Management System)",
        _ => product.BrandName(),
    };

    /// <summary>True for the two products (SocietySphere and EducationSphere).</summary>
    public static bool IsProduct(this ProductInterest product) =>
        product is ProductInterest.SocietyManagementSoftware or ProductInterest.EducationManagementSoftware;
}
