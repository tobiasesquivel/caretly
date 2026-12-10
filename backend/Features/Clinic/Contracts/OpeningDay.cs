namespace Clinica.Features.Clinic.Contracts;

public sealed record OpeningDay(int Day, bool IsOpen, TimeOnly Opens, TimeOnly Closes);
