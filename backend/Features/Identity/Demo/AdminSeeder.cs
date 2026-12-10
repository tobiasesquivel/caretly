using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Demo;

internal sealed class AdminSeeder(IdentityDbContext db, Passwords passwords, IConfiguration configuration, TimeProvider time, ILogger<AdminSeeder> logger)
    : IDatabaseSeeder
{
    public int Order => 20;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (await db.Accounts.AnyAsync(a => a.Role == Role.Admin, cancellationToken))
        {
            return;
        }

        var email = configuration["Bootstrap:AdminEmail"];
        var password = configuration["Bootstrap:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("No admin exists. Set Bootstrap:AdminEmail and Bootstrap:AdminPassword to create the first one.");
            return;
        }

        db.Accounts.Add(Account.Create(
            new NewAccount(
                Role.Admin,
                email,
                configuration["Bootstrap:AdminFirstName"] ?? "Admin",
                configuration["Bootstrap:AdminLastName"] ?? "Clínica",
                "10000000",
                new DateOnly(1980, 1, 1),
                "es"),
            passwords.Hash(password),
            AccountStatus.Active,
            time.GetUtcNow()));
        await db.SaveChangesAsync(cancellationToken);
    }
}
