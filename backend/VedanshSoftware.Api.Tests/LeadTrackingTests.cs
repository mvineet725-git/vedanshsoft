using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using VedanshSoftware.Api.Common;
using Xunit;

namespace VedanshSoftware.Api.Tests;

/// <summary>Roadmap R-19: lead statuses, closing reasons, history, campaigns and data checks.</summary>
public class LeadTrackingTests : IClassFixture<BehindProxyFactory>
{
    private readonly BehindProxyFactory _factory;

    public LeadTrackingTests(BehindProxyFactory factory)
    {
        _factory = factory;
    }

    [Theory]
    [InlineData("+91 98765 43210", "+919876543210")]
    [InlineData("919876543210", "+919876543210")]
    [InlineData("9876543210", "+919876543210")]
    [InlineData("+91-9876543210", "+919876543210")]
    [InlineData("+14155550123", "+14155550123")]
    public void Mobile_numbers_are_stored_in_one_format(string raw, string expected)
    {
        PhoneNumber.Normalize(raw).Should().Be(expected);
    }

    [Fact]
    public async Task The_same_mobile_in_different_formats_is_one_inquiry_and_the_second_sender_sees_their_own_name()
    {
        var client = _factory.CreateClientWithNewVisitorPerRequest();
        var first = await client.PostAsJsonAsync("/api/enquiries",
            TestHelpers.ValidEnquiryPayload("1") with { MobileNumber = "+91 9800000101" });
        var second = await client.PostAsJsonAsync("/api/enquiries",
            TestHelpers.ValidEnquiryPayload("1") with { MobileNumber = "9800000101", FullName = "Another Person" });

        var firstBody = await first.Content.ReadFromJsonAsync<JsonElement>();
        var secondBody = await second.Content.ReadFromJsonAsync<JsonElement>();
        secondBody.GetProperty("enquiryReferenceNumber").GetString()
            .Should().Be(firstBody.GetProperty("enquiryReferenceNumber").GetString());
        secondBody.GetProperty("fullName").GetString().Should().Be("Another Person");
    }

    [Theory]
    [InlineData("productInterestedIn", 99)]
    [InlineData("enquirySource", 42)]
    [InlineData("preferredContactMethod", 7)]
    public async Task Unknown_enum_values_are_rejected(string field, int value)
    {
        var client = _factory.CreateClientWithNewVisitorPerRequest();
        var payload = JsonSerializer.SerializeToNode(TestHelpers.ValidEnquiryPayload("2"),
            new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
        payload[field] = value;

        var response = await client.PostAsJsonAsync("/api/enquiries", payload);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Campaign_closing_reason_and_status_history_are_recorded()
    {
        var anonymous = _factory.CreateClientWithNewVisitorPerRequest();
        var payload = JsonSerializer.SerializeToNode(TestHelpers.ValidEnquiryPayload("3") with { MobileNumber = "9800000303" },
            new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
        payload["utmSource"] = "google";
        payload["utmMedium"] = "cpc";
        payload["utmCampaign"] = "new-year";
        var submit = await anonymous.PostAsJsonAsync("/api/enquiries", payload);
        submit.EnsureSuccessStatusCode();

        var admin = await AdminClientAsync();
        var id = await FindIdByMobileAsync(admin, "+919800000303");

        var demoDone = await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 8 });
        demoDone.StatusCode.Should().Be(HttpStatusCode.OK);

        var closed = await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 5, closedReason = 1 });
        var closedDetail = await closed.Content.ReadFromJsonAsync<JsonElement>();
        closedDetail.GetProperty("closedReason").GetInt32().Should().Be(1); // Price
        closedDetail.GetProperty("utmSource").GetString().Should().Be("google");
        closedDetail.GetProperty("utmCampaign").GetString().Should().Be("new-year");
        closedDetail.GetProperty("mobileNumber").GetString().Should().Be("+919800000303");
        closedDetail.GetProperty("createdAt").GetString().Should().EndWith("Z", "times read from the database are UTC");

        var reopened = await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 1, closedReason = 1 });
        var detail = await reopened.Content.ReadFromJsonAsync<JsonElement>();
        detail.GetProperty("closedReason").ValueKind.Should().Be(JsonValueKind.Null, "a reason only belongs to Closed");

        var history = detail.GetProperty("statusHistory").EnumerateArray().ToList();
        history.Should().HaveCount(3);
        history[0].GetProperty("fromStatus").GetInt32().Should().Be(5);
        history[0].GetProperty("toStatus").GetInt32().Should().Be(1);
        history[1].GetProperty("toStatus").GetInt32().Should().Be(5);
        history[1].GetProperty("closedReason").GetInt32().Should().Be(1);
        history[2].GetProperty("fromStatus").GetInt32().Should().Be(0);
        history[2].GetProperty("toStatus").GetInt32().Should().Be(8);
        history.Should().OnlyContain(h => h.GetProperty("changedBy").GetString() == TestHelpers.TestAdminEmail);

        var csv = await admin.GetStringAsync("/api/admin/enquiries/export");
        csv.Split('\n')[0].Trim().Should().EndWith("ClosedReason,UtmSource,UtmMedium,UtmCampaign");
        csv.Should().Contain("google,cpc,new-year");
    }

    [Fact]
    public async Task Unknown_status_or_closing_reason_is_rejected()
    {
        var admin = await AdminClientAsync();
        var anonymous = _factory.CreateClientWithNewVisitorPerRequest();
        (await anonymous.PostAsJsonAsync("/api/enquiries", TestHelpers.ValidEnquiryPayload("4") with { MobileNumber = "9800000404" }))
            .EnsureSuccessStatusCode();
        var id = await FindIdByMobileAsync(admin, "+919800000404");

        (await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 99 })).StatusCode
            .Should().Be(HttpStatusCode.BadRequest);
        (await admin.PatchAsJsonAsync($"/api/enquiries/{id}/status", new { status = 5, closedReason = 77 })).StatusCode
            .Should().Be(HttpStatusCode.BadRequest);
    }

    private async Task<HttpClient> AdminClientAsync()
    {
        await TestHelpers.SeedAdminAndStaffAsync(_factory);
        var client = _factory.CreateClientWithNewVisitorPerRequest();
        var login = await client.PostAsJsonAsync("/api/auth/login",
            new { email = TestHelpers.TestAdminEmail, password = TestHelpers.TestAdminPassword });
        login.EnsureSuccessStatusCode();
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static async Task<int> FindIdByMobileAsync(HttpClient admin, string mobile)
    {
        var result = await admin.GetFromJsonAsync<JsonElement>($"/api/enquiries?search={Uri.EscapeDataString(mobile)}");
        return result.GetProperty("items").EnumerateArray().Single().GetProperty("enquiryId").GetInt32();
    }
}
