using Clinica.Features.Clinic.Contracts;

namespace Clinica.Features.Scheduling.Domain;

internal static class SlotCalculator
{
    public static IReadOnlyList<SlotDay> Calculate(
        ClinicRules rules,
        Schedule schedule,
        Guid specialtyId,
        int minutes,
        IReadOnlyList<BusyRange> busy,
        DateOnly firstDay,
        int days,
        DateTimeOffset now)
    {
        var result = new List<SlotDay>();
        for (var offset = 0; offset < days; offset++)
        {
            var date = firstDay.AddDays(offset);
            if (schedule.IsOff(date))
            {
                continue;
            }

            var hours = rules.HoursFor(date.DayOfWeek);
            if (!hours.IsOpen)
            {
                continue;
            }

            var slots = new List<Slot>();
            foreach (var window in schedule.Windows.Where(w => w.Day == (int)date.DayOfWeek && w.SpecialtyId == specialtyId))
            {
                var start = window.Starts < hours.Opens ? hours.Opens : window.Starts;
                var end = window.Ends > hours.Closes ? hours.Closes : window.Ends;
                for (var time = start; time.AddMinutes(minutes) <= end && time.AddMinutes(minutes) > time; time = time.AddMinutes(minutes))
                {
                    var startsAt = rules.ToInstant(date, time);
                    if (startsAt <= now)
                    {
                        continue;
                    }

                    var endsAt = startsAt.AddMinutes(minutes);
                    var taken = busy.Any(b => b.Starts < endsAt && startsAt < b.Ends);
                    slots.Add(new Slot(startsAt, !taken));
                }
            }

            if (slots.Count > 0)
            {
                result.Add(new SlotDay(date, [.. slots.OrderBy(s => s.StartsAt)]));
            }
        }

        return result;
    }
}
