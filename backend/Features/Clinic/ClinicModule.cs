using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Clinic.Domain;
using Clinica.Features.Clinic.Persistence;
using Microsoft.Extensions.Caching.Memory;

namespace Clinica.Features.Clinic;

internal sealed class ClinicModule(ClinicDbContext db, IMemoryCache cache) : IClinicModule
{
    private const string CacheKey = "clinic:rules";

    public async Task<ClinicRules> GetRulesAsync(CancellationToken cancellationToken)
    {
        if (cache.TryGetValue(CacheKey, out ClinicRules? cached) && cached is not null)
        {
            return cached;
        }

        var settings = await db.Settings.AsNoTracking().SingleAsync(cancellationToken);
        var rules = ToRules(settings);
        cache.Set(CacheKey, rules, TimeSpan.FromMinutes(1));
        return rules;
    }

    public void Invalidate() => cache.Remove(CacheKey);

    private static ClinicRules ToRules(ClinicSettings s) => new(
        s.Name,
        s.BrandColor,
        FileUrl.For(s.LogoFileId),
        s.Address,
        s.Phone,
        s.Email,
        s.TimeZone,
        s.DefaultLanguage,
        [.. s.OpeningHours.OrderBy(d => d.Day)],
        s.MinAppointmentMinutes,
        s.BookingWindowDays,
        s.CancellationNoticeHours,
        s.ReminderHours,
        s.AllowPatientRegistration,
        s.AllowSpecialistRegistration,
        s.RequireEmailVerification,
        s.RequireSpecialistApproval,
        s.CaptchaEnabled);
}
