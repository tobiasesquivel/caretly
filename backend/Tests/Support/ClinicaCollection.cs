namespace Clinica.Tests.Support;

[CollectionDefinition(Name)]
public sealed class ClinicaCollection : ICollectionFixture<ClinicaFixture>
{
    public const string Name = "clinica";
}
