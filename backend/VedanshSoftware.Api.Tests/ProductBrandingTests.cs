using VedanshSoftware.Api.Common;
using VedanshSoftware.Api.Models;
using Xunit;

namespace VedanshSoftware.Api.Tests;

public class ProductBrandingTests
{
    [Theory]
    [InlineData(ProductInterest.SocietyManagementSoftware, "SocietySphere", "SocietySphere (Society Management System)", true)]
    [InlineData(ProductInterest.EducationManagementSoftware, "EducationSphere", "EducationSphere (Education Management System)", true)]
    [InlineData(ProductInterest.CustomSoftwareDevelopment, "Custom Software Development", "Custom Software Development", false)]
    [InlineData(ProductInterest.OtherEnquiry, "General Inquiry", "General Inquiry", false)]
    public void Maps_each_product_interest_to_its_customer_facing_name(
        ProductInterest product, string brandName, string displayName, bool isProduct)
    {
        Assert.Equal(brandName, product.BrandName());
        Assert.Equal(displayName, product.DisplayName());
        Assert.Equal(isProduct, product.IsProduct());
    }

    [Fact]
    public void Enum_values_stored_in_the_database_are_unchanged()
    {
        Assert.Equal(0, (int)ProductInterest.SocietyManagementSoftware);
        Assert.Equal(1, (int)ProductInterest.EducationManagementSoftware);
        Assert.Equal(2, (int)ProductInterest.CustomSoftwareDevelopment);
        Assert.Equal(3, (int)ProductInterest.OtherEnquiry);
    }
}
