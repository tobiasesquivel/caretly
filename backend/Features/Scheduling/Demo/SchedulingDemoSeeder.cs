using System.Globalization;
using Clinica.Features.Catalog.Contracts;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Identity.Contracts;
using Clinica.Features.Scheduling.Domain;
using Clinica.Features.Scheduling.Persistence;

namespace Clinica.Features.Scheduling.Demo;

internal sealed class SchedulingDemoSeeder(
    SchedulingDbContext db,
    IIdentityModule identity,
    ICatalogModule catalog,
    IClinicModule clinic,
    IConfiguration configuration,
    TimeProvider time) : IDatabaseSeeder
{
    private const int PastDays = 60;
    private const int FutureDays = 14;

    public int Order => 50;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (!configuration.GetValue("Demo:Enabled", false) || await db.Appointments.AnyAsync(cancellationToken))
        {
            return;
        }

        var random = new Random(4242);
        var rules = await clinic.GetRulesAsync(cancellationToken);
        var now = time.GetUtcNow();
        var today = rules.Today(time);
        var specialists = await identity.ListActiveAsync(Role.Specialist, cancellationToken);
        var patients = await identity.ListActiveAsync(Role.Patient, cancellationToken);
        if (specialists.Count == 0 || patients.Count == 0)
        {
            return;
        }

        var offerings = await catalog.GetOfferingsAsync([.. specialists.Select(s => s.Id)], cancellationToken);
        var fields = await db.RecordFields.AsNoTracking().Where(f => f.IsActive).OrderBy(f => f.Order).ToListAsync(cancellationToken);
        var weightedPatients = patients.SelectMany((p, i) => Enumerable.Repeat(p, i < 3 ? 4 : 1)).ToList();
        var schedules = new Dictionary<Guid, Schedule>();

        foreach (var specialist in specialists)
        {
            var offered = offerings.GetValueOrDefault(specialist.Id) ?? [];
            if (offered.Count == 0)
            {
                continue;
            }

            var morning = offered[0].SpecialtyId;
            var afternoon = offered.Count > 1 ? offered[1].SpecialtyId : offered[0].SpecialtyId;
            var windows = new List<AvailabilityWindow>();
            for (var day = 1; day <= 5; day++)
            {
                windows.Add(new AvailabilityWindow(Guid.CreateVersion7(), day, new TimeOnly(9, 0), new TimeOnly(13, 0), morning));
                if (offered.Count > 1 || day % 2 == 0)
                {
                    windows.Add(new AvailabilityWindow(Guid.CreateVersion7(), day, new TimeOnly(14, 0), new TimeOnly(18, 0), afternoon));
                }
            }

            if (random.NextDouble() < 0.5)
            {
                windows.Add(new AvailabilityWindow(Guid.CreateVersion7(), 6, new TimeOnly(9, 0), new TimeOnly(12, 0), morning));
            }

            var schedule = Schedule.Create(specialist.Id);
            var timeOff = schedules.Count == 2
                ? new List<TimeOff> { new(Guid.CreateVersion7(), today.AddDays(20), today.AddDays(27), "Congreso anual") }
                : [];
            schedule.Replace(windows, timeOff);
            schedules[specialist.Id] = schedule;
            db.Schedules.Add(schedule);
        }

        await db.SaveChangesAsync(cancellationToken);

        var patientSlots = new HashSet<(Guid, DateTimeOffset)>();
        foreach (var specialist in specialists.Where(s => schedules.ContainsKey(s.Id)))
        {
            var schedule = schedules[specialist.Id];
            foreach (var offering in offerings[specialist.Id])
            {
                var days = SlotCalculator.Calculate(rules, schedule, offering.SpecialtyId, offering.Minutes, [], today.AddDays(-PastDays), PastDays + FutureDays, DateTimeOffset.MinValue);
                foreach (var slot in days.SelectMany(d => d.Slots))
                {
                    var past = slot.StartsAt < now;
                    if (random.NextDouble() > (past ? 0.36 : 0.3))
                    {
                        continue;
                    }

                    var patient = weightedPatients[random.Next(weightedPatients.Count)];
                    if (!patientSlots.Add((patient.Id, slot.StartsAt)))
                    {
                        continue;
                    }

                    var createdAt = slot.StartsAt.AddDays(-random.Next(1, 12)).AddMinutes(-random.Next(0, 600));
                    if (createdAt > now)
                    {
                        createdAt = now.AddMinutes(-random.Next(5, 600));
                    }

                    var appointment = Appointment.Book(
                        patient.Id, patient.FullName, specialist.Id, specialist.FullName,
                        offering.SpecialtyId, offering.Name, offering.Icon, slot.StartsAt, offering.Minutes, patient.Id, createdAt);
                    Evolve(appointment, past, now, createdAt, fields, random);
                    db.Appointments.Add(appointment);
                }
            }

            await db.SaveChangesAsync(cancellationToken);
            db.ChangeTracker.Clear();
        }
    }

    private static void Evolve(Appointment a, bool past, DateTimeOffset now, DateTimeOffset createdAt, List<RecordField> fields, Random random)
    {
        var roll = random.NextDouble();
        var acceptedAt = createdAt.AddHours(random.Next(1, 20));
        if (acceptedAt > now)
        {
            acceptedAt = now;
        }

        if (!past)
        {
            if (roll < 0.45)
            {
                return;
            }

            if (roll < 0.9)
            {
                a.Accept(acceptedAt);
                return;
            }

            a.Cancel(Pick(DemoText.CancelReasons, random), random.NextDouble() < 0.7 ? Role.Patient : Role.Specialist, acceptedAt);
            return;
        }

        if (roll < 0.14)
        {
            a.Cancel(Pick(DemoText.CancelReasons, random), random.NextDouble() < 0.7 ? Role.Patient : Role.Specialist, acceptedAt);
            return;
        }

        if (roll < 0.2)
        {
            a.Reject(Pick(DemoText.RejectReasons, random), acceptedAt);
            return;
        }

        a.Accept(acceptedAt);
        if (now - a.StartsAt < TimeSpan.FromDays(2) && random.NextDouble() < 0.35)
        {
            return;
        }

        var completedAt = a.EndsAt.AddMinutes(random.Next(0, 30));
        a.Complete(Pick(DemoText.Reviews, random), Record(fields, random), completedAt < now ? completedAt : now);
        if (random.NextDouble() < 0.75)
        {
            var stars = random.NextDouble() switch { < 0.55 => 5, < 0.85 => 4, < 0.95 => 3, _ => 2 };
            a.Rate(stars, random.NextDouble() < 0.6 ? Pick(DemoText.RatingComments, random) : null, completedAt.AddHours(random.Next(1, 48)));
        }

        if (random.NextDouble() < 0.55)
        {
            var overall = random.NextDouble() switch { < 0.5 => 5, < 0.82 => 4, < 0.95 => 3, _ => 2 };
            var punctuality = random.NextDouble() switch { < 0.2 => Punctuality.Early, < 0.8 => Punctuality.OnTime, _ => Punctuality.Late };
            var highlights = SurveyAnswers.AllowedHighlights.Where(_ => random.NextDouble() < 0.45).ToList();
            a.AnswerSurvey(new SurveyAnswers(overall, punctuality, highlights, Math.Clamp(overall * 2 + random.Next(-1, 1), 0, 10), random.NextDouble() < 0.4 ? Pick(DemoText.RatingComments, random) : null, completedAt.AddHours(random.Next(2, 72))));
        }
    }

    private static ClinicalRecord Record(List<RecordField> fields, Random random)
    {
        var extras = DemoText.Extras.OrderBy(_ => random.Next()).Take(random.Next(0, 3)).Select(e => new RecordExtra(e.Key, e.Value)).ToList();
        var values = new List<RecordFieldValue>();
        foreach (var field in fields)
        {
            if (random.NextDouble() < 0.25)
            {
                continue;
            }

            var value = field.Kind switch
            {
                RecordFieldKind.Range => random.Next(0, 60).ToString(CultureInfo.InvariantCulture),
                RecordFieldKind.Number => random.Next(58, 96).ToString(CultureInfo.InvariantCulture),
                RecordFieldKind.Boolean => random.NextDouble() < 0.2 ? "true" : "false",
                _ => "Sin observaciones",
            };
            values.Add(new RecordFieldValue(field.Id, field.Label, field.Kind, field.Unit, value));
        }

        return new ClinicalRecord(
            random.Next(150, 192),
            Math.Round((decimal)(50 + random.NextDouble() * 45), 1),
            Math.Round((decimal)(36 + random.NextDouble() * 1.6), 1),
            $"{random.Next(105, 138)}/{random.Next(68, 88)}",
            extras,
            values);
    }

    private static string Pick(string[] options, Random random) => options[random.Next(options.Length)];
}
