using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Identity.Access;

internal static class SpecialistNotices
{
    public static async Task NotifyAdminsAsync(
        Account specialist,
        ICatalogModule catalog,
        IIdentityModule identity,
        INotificationsModule notifications,
        CancellationToken cancellationToken)
    {
        var admins = await identity.ListActiveAsync(Role.Admin, cancellationToken);
        var offerings = await catalog.GetOfferingsAsync([specialist.Id], cancellationToken);
        var specialties = string.Join(", ", (offerings.GetValueOrDefault(specialist.Id) ?? []).Select(o => o.Name));
        await notifications.EnqueueAsync(
            [
                .. admins.Select(admin => new EmailRequest(
                    admin.Email,
                    admin.Language,
                    EmailTemplate.SpecialistPendingApproval,
                    new Dictionary<string, string> { ["name"] = specialist.FullName, ["specialties"] = specialties })),
            ],
            cancellationToken);
    }
}
