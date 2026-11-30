namespace Sandlada.Okyct.Ports.Inbound;

public sealed record ResolvedRoleCoordinate(
    string Role,
    double Hue,
    double Chroma,
    bool IsExtra,
    PaletteRoleRuleKind SourceKind,
    string? HueDependency = null,
    string? ChromaDependency = null);
