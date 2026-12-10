using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Identity.Access;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;
using Clinica.Features.Identity.Register;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Identity.Users;

internal sealed class UsersHandler(
    IdentityDbContext db,
    ICatalogModule catalog,
    AccountCreator creator,
    SessionManager sessions,
    INotificationsModule notifications,
    IEventPublisher events,
    ICurrentUser user)
{
    public const int ExportLimit = 10_000;

    public async Task<Page<UserRowResponse>> ListAsync(UsersQuery query, CancellationToken cancellationToken)
    {
        var take = new PageQuery(query.Cursor, query.Limit).Take;
        var source = Filter(query);
        var total = await source.CountAsync(cancellationToken);
        if (Cursor.Decode<UsersCursor>(query.Cursor) is { } after)
        {
            source = source.Where(a => EF.Functions.LessThan(ValueTuple.Create(a.CreatedAt, a.Id), ValueTuple.Create(after.CreatedAt, after.Id)));
        }

        var accounts = await source
            .OrderByDescending(a => a.CreatedAt)
            .ThenByDescending(a => a.Id)
            .Take(take + 1)
            .ToListAsync(cancellationToken);
        var rows = await ToRowsAsync(accounts, cancellationToken);
        return Cursor.ToPage(rows, take, total, r => new UsersCursor(r.CreatedAt, r.Id));
    }

    public async Task<IReadOnlyList<UserRowResponse>> ExportAsync(UsersQuery query, CancellationToken cancellationToken)
    {
        var accounts = await Filter(query)
            .OrderBy(a => a.Role)
            .ThenBy(a => a.LastName)
            .Take(ExportLimit)
            .ToListAsync(cancellationToken);
        return await ToRowsAsync(accounts, cancellationToken);
    }

    public async Task<ErrorOr<UserRowResponse>> CreateAsync(AccountForm form, CancellationToken cancellationToken)
    {
        var role = form.Role switch
        {
            "admin" => Role.Admin,
            "specialist" => Role.Specialist,
            _ => Role.Patient,
        };
        var created = await creator.CreateAsync(form, role, AccountStatus.Active, form.Language ?? "es", cancellationToken);
        if (created.IsError)
        {
            return created.Errors;
        }

        return (await ToRowsAsync([created.Value], cancellationToken))[0];
    }

    public async Task<ErrorOr<UserRowResponse>> ChangeStatusAsync(Guid id, ChangeStatusRequest request, CancellationToken cancellationToken)
    {
        if (request.Status is not (AccountStatus.Active or AccountStatus.Disabled))
        {
            return Error.Validation("Account.InvalidStatus", "Status must be active or disabled.");
        }

        if (id == user.Id)
        {
            return IdentityErrors.CannotChangeSelf;
        }

        var account = await db.Accounts.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        if (account is null)
        {
            return IdentityErrors.UserNotFound;
        }

        var previous = account.Status;
        if (previous != request.Status)
        {
            account.SetStatus(request.Status);
            await db.SaveChangesAsync(cancellationToken);

            if (request.Status == AccountStatus.Disabled)
            {
                await sessions.CloseAllAsync(account.Id, keepCurrent: false, cancellationToken);
                await events.PublishAsync(new AccountDisabled(account.Id, account.Role), cancellationToken);
            }
            else if (previous is AccountStatus.PendingApproval or AccountStatus.PendingVerification)
            {
                await notifications.EnqueueAsync(
                    [new EmailRequest(account.Email, account.Language, EmailTemplate.AccountApproved, new Dictionary<string, string> { ["name"] = account.FirstName })],
                    cancellationToken);
            }
        }

        return (await ToRowsAsync([account], cancellationToken))[0];
    }

    private IQueryable<Account> Filter(UsersQuery query)
    {
        var source = db.Accounts.AsNoTracking();
        if (Enum.TryParse<Role>(query.Role, ignoreCase: true, out var role))
        {
            source = source.Where(a => a.Role == role);
        }

        if (Enum.TryParse<AccountStatus>(query.Status, ignoreCase: true, out var status))
        {
            source = source.Where(a => a.Status == status);
        }

        if (SearchText.Pattern(query.Q) is { } pattern)
        {
            source = source.Where(a => EF.Functions.ILike(a.SearchText, pattern));
        }

        return source;
    }

    private async Task<List<UserRowResponse>> ToRowsAsync(IReadOnlyList<Account> accounts, CancellationToken cancellationToken)
    {
        var offerings = await catalog.GetOfferingsAsync([.. accounts.Where(a => a.Role == Role.Specialist).Select(a => a.Id)], cancellationToken);
        var insurances = await catalog.GetInsuranceNamesAsync([.. accounts.Where(a => a.InsuranceId is not null).Select(a => a.InsuranceId!.Value).Distinct()], cancellationToken);
        return
        [
            .. accounts.Select(a => new UserRowResponse(
                a.Id,
                a.Role,
                a.Status,
                a.FullName,
                a.Email,
                a.NationalId,
                FileUrl.For(a.AvatarFileId),
                a.CreatedAt,
                a.LastLoginAt,
                [.. (offerings.GetValueOrDefault(a.Id) ?? []).Select(o => o.Name)],
                a.InsuranceId is { } insuranceId ? insurances.GetValueOrDefault(insuranceId) : null)),
        ];
    }
}
