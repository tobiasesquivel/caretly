using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Demo;

internal static class DemoAccountsEndpoint
{
    public static void Map(RouteGroupBuilder auth) =>
        auth.MapGet("/demo-accounts", async (IConfiguration configuration, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            if (!configuration.GetValue("Demo:Enabled", false))
            {
                return IdentityErrors.DemoDisabled.ToProblemList();
            }

            var emails = DemoPeople.All.Where(p => p.QuickAccess).Select(p => p.Email).ToList();
            var accounts = await db.Accounts.AsNoTracking()
                .Where(a => emails.Contains(a.Email) && a.Status == AccountStatus.Active)
                .ToListAsync(cancellationToken);
            return TypedResults.Ok(accounts
                .OrderBy(a => emails.IndexOf(a.Email))
                .Select(a => new DemoAccountResponse(a.Email, DemoPeople.Password, a.Role, a.FullName, FileUrl.For(a.AvatarFileId)))
                .ToList());
        })
        .AllowAnonymous();
}
