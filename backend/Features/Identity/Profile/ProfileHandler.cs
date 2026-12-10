using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Files.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Identity.Domain;
using Clinica.Features.Identity.Persistence;

namespace Clinica.Features.Identity.Profile;

internal sealed class ProfileHandler(
    IdentityDbContext db,
    ProfileReader reader,
    ICatalogModule catalog,
    IFilesModule files,
    IEventPublisher events,
    ICurrentUser user)
{
    public async Task<ErrorOr<ProfileResponse>> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
        return account is null ? IdentityErrors.UserNotFound : await reader.ReadAsync(account, cancellationToken);
    }

    public async Task<ErrorOr<ProfileResponse>> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FirstAsync(a => a.Id == user.Id, cancellationToken);
        if (account.Version != request.Version)
        {
            return IdentityErrors.AccountConflict;
        }

        if (account.Role == Role.Patient
            && (request.InsuranceId is not { } insuranceId
                || (insuranceId != account.InsuranceId && !await catalog.IsInsuranceActiveAsync(insuranceId, cancellationToken))))
        {
            return IdentityErrors.InsuranceNotFound;
        }

        var renamed = account.UpdateProfile(request.FirstName, request.LastName, request.Phone, request.BirthDate, request.InsuranceId, request.InsuranceNumber, request.Bio);
        await db.SaveChangesAsync(cancellationToken);
        if (renamed)
        {
            await events.PublishAsync(new PersonRenamed(account.Id, account.FullName), cancellationToken);
        }

        return await reader.ReadAsync(account, cancellationToken);
    }

    public async Task<ErrorOr<ProfileResponse>> ReplaceImageAsync(string slot, IFormFile file, CancellationToken cancellationToken)
    {
        var account = await db.Accounts.FirstAsync(a => a.Id == user.Id, cancellationToken);
        ImageSlot? parsed = slot switch
        {
            "avatar" => ImageSlot.Avatar,
            "second" when account.Role == Role.Patient => ImageSlot.Second,
            _ => null,
        };
        if (parsed is null)
        {
            return IdentityErrors.InvalidSlot;
        }

        var saved = await files.SaveImageAsync(file, cancellationToken);
        if (saved.IsError)
        {
            return saved.Errors;
        }

        var previous = account.ReplaceImage(parsed.Value, saved.Value);
        await db.SaveChangesAsync(cancellationToken);
        await files.DeleteAsync(previous, cancellationToken);
        return await reader.ReadAsync(account, cancellationToken);
    }
}
