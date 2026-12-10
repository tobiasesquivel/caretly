using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Demo;

internal sealed class DemoPeopleSeeder(
    IdentityDbContext db,
    ICatalogModule catalog,
    Passwords passwords,
    IConfiguration configuration,
    TimeProvider time) : IDatabaseSeeder
{
    private static readonly string[] Agents =
    [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0",
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) Safari/605.1.15",
        "Mozilla/5.0 (Linux; Android 15) Chrome/131.0 Mobile",
    ];

    public int Order => 30;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (!configuration.GetValue("Demo:Enabled", false) || await db.Accounts.AnyAsync(a => a.Email == DemoPeople.All[0].Email, cancellationToken))
        {
            return;
        }

        var now = time.GetUtcNow();
        var hash = passwords.Hash(DemoPeople.Password);
        var insuranceIds = await catalog.ListActiveInsuranceIdsAsync(cancellationToken);
        var random = new Random(20261210);
        var accounts = new List<Account>();
        foreach (var person in DemoPeople.All)
        {
            var status = person.PendingApproval ? AccountStatus.PendingApproval : AccountStatus.Active;
            var account = Account.Create(
                new NewAccount(
                    person.Role,
                    person.Email,
                    person.FirstName,
                    person.LastName,
                    person.NationalId,
                    person.BirthDate,
                    "es",
                    $"+54 11 {random.Next(4000, 6999)}-{random.Next(1000, 9999)}",
                    InsuranceId: person.Role == Role.Patient && insuranceIds.Count > 0 ? insuranceIds[random.Next(insuranceIds.Count)] : null,
                    InsuranceNumber: person.Role == Role.Patient ? $"{random.Next(100000, 999999)}-{random.Next(10, 99)}" : null,
                    Bio: person.Bio),
                hash,
                status,
                now.AddDays(-random.Next(61, 120)));
            accounts.Add(account);
            db.Accounts.Add(account);
        }

        await db.SaveChangesAsync(cancellationToken);

        foreach (var (person, account) in DemoPeople.All.Zip(accounts))
        {
            if (person.Role == Role.Specialist)
            {
                await catalog.SetOfferingsAsync(account.Id, [.. person.Specialties.Select(name => new OfferingInput(null, name, null))], cancellationToken);
            }
        }

        foreach (var account in accounts.Where(a => a.Status == AccountStatus.Active))
        {
            var logins = account.Role == Role.Admin ? 40 : account.Role == Role.Specialist ? 30 : random.Next(4, 14);
            for (var i = 0; i < logins; i++)
            {
                var at = now.AddDays(-random.NextDouble() * 60).AddMinutes(random.Next(0, 600));
                var failed = random.NextDouble() < 0.08;
                db.LoginEvents.Add(LoginEvent.Record(account.Email, account, !failed, failed ? "Auth.InvalidCredentials" : null, $"190.{random.Next(0, 255)}.{random.Next(0, 255)}.{random.Next(1, 254)}", Agents[random.Next(Agents.Length)], at));
            }

            account.RecordLogin(now.AddHours(-random.Next(1, 72)));
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
