namespace Sandlada.Okyct.Ports.Inbound;

public sealed record ResolvedVariantCoordinates(
    string VariantId,
    string VariantName,
    double SeedHue,
    double SeedChroma,
    IReadOnlyDictionary<string, ResolvedRoleCoordinate> Roles);
