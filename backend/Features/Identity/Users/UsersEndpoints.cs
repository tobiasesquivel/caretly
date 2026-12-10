using Clinica.Features.Identity.Profile;
using Clinica.Features.Identity.Register;

namespace Clinica.Features.Identity.Users;

internal static class UsersEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/users").WithTags("Users").RequireAuthorization(Policies.Admin);

        group.MapGet("/", async ([AsParameters] UsersQuery query, UsersHandler handler, CancellationToken cancellationToken) =>
        {
            if (query.Format == "xlsx")
            {
                var rows = await handler.ExportAsync(query, cancellationToken);
                return Excel.File(
                    "usuarios",
                    "Usuarios",
                    ["Nombre", "Email", "DNI", "Rol", "Estado", "Especialidades", "Obra social", "Alta", "Último ingreso"],
                    rows.Select(r => new object?[]
                    {
                        r.FullName, r.Email, r.NationalId, r.Role.ToString(), r.Status.ToString(),
                        string.Join(", ", r.Specialties), r.Insurance, r.CreatedAt, r.LastLoginAt,
                    }));
            }

            return TypedResults.Ok(await handler.ListAsync(query, cancellationToken));
        });

        group.MapGet("/{id:guid}", async (Guid id, ProfileHandler handler, CancellationToken cancellationToken) =>
            (await handler.GetAsync(id, cancellationToken)).ToOk());

        group.MapPost("/", async ([FromForm] AccountForm form, UsersHandler handler, CancellationToken cancellationToken) =>
            (await handler.CreateAsync(form, cancellationToken)).ToCreated(u => $"/api/v1/users/{u.Id}"))
            .DisableAntiforgery()
            .Validate<AccountForm>()
            .WithTransaction()
            .WithIdempotency();

        group.MapPut("/{id:guid}/status", async (Guid id, ChangeStatusRequest request, UsersHandler handler, CancellationToken cancellationToken) =>
            (await handler.ChangeStatusAsync(id, request, cancellationToken)).ToOk())
            .WithTransaction();
    }
}
