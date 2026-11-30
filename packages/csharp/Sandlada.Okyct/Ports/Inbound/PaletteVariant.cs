using System.Collections.ObjectModel;

namespace Sandlada.Okyct.Ports.Inbound;

public sealed record PaletteVariant
{
    public static readonly IReadOnlyList<string> StandardRoleKeys =
    [
        "primary",
        "secondary",
        "tertiary",
        "neutral",
        "neutralVariant",
        "error",
        "warning",
        "success",
        "info",
    ];

    private static readonly HashSet<string> StandardRoleSet = new(StandardRoleKeys, StringComparer.Ordinal);

    private static readonly IReadOnlyDictionary<string, PaletteRoleRule> EmptyExtras =
        new ReadOnlyDictionary<string, PaletteRoleRule>(new Dictionary<string, PaletteRoleRule>(StringComparer.Ordinal));

    public string Id { get; }
    public string Name { get; }
    public IReadOnlyDictionary<string, PaletteRoleRule> Roles { get; }
    public IReadOnlyDictionary<string, PaletteRoleRule> Extras { get; }

    private PaletteVariant(
        string id,
        string name,
        IReadOnlyDictionary<string, PaletteRoleRule> roles,
        IReadOnlyDictionary<string, PaletteRoleRule> extras)
    {
        Id = id;
        Name = name;
        Roles = roles;
        Extras = extras;
    }

    private static PaletteRoleRule Param(HueRule hue, ChromaRule chroma) => PaletteRoleRule.Parametric(hue, chroma);

    private static Dictionary<string, PaletteRoleRule> CreateBaseRoles(
        PaletteRoleRule primary,
        PaletteRoleRule secondary,
        PaletteRoleRule tertiary,
        PaletteRoleRule neutral,
        PaletteRoleRule neutralVariant) => new(StringComparer.Ordinal)
    {
        ["primary"] = primary,
        ["secondary"] = secondary,
        ["tertiary"] = tertiary,
        ["neutral"] = neutral,
        ["neutralVariant"] = neutralVariant,
        ["error"] = PaletteRoleRule.FromHex("#BA1A1A", harmonize: true, harmonizeMaxShift: 15),
        ["warning"] = PaletteRoleRule.FromHex("#E69900", harmonize: true, harmonizeMaxShift: 18),
        ["success"] = PaletteRoleRule.FromHex("#1E8E3E", harmonize: true, harmonizeMaxShift: 18),
        ["info"] = PaletteRoleRule.FromHex("#0288D1", harmonize: true, harmonizeMaxShift: 18),
    };

    public static PaletteVariant TonalSpot { get; } = new(
        "tonalSpot",
        "Tonal Spot",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Scale(1.0, min: 0.09, max: 0.18, preserveAchromatic: true)),
            Param(HueRule.Offset(15), ChromaRule.Scale(0.45, min: 0.04, preserveAchromatic: true)),
            Param(HueRule.Offset(60), ChromaRule.Scale(0.65, min: 0.06, preserveAchromatic: true)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 1.0)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 2.2)))),
        EmptyExtras);

    public static PaletteVariant Vibrant { get; } = new(
        "vibrant",
        "Vibrant",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Scale(1.0, min: 0.12, preserveAchromatic: true)),
            Param(HueRule.Offset(25), ChromaRule.Scale(0.7, min: 0.08, preserveAchromatic: true)),
            Param(HueRule.Offset(60), ChromaRule.Scale(0.85, min: 0.1, preserveAchromatic: true)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 1.5)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 2.2 * 1.3)))),
        EmptyExtras);

    public static PaletteVariant Expressive { get; } = new(
        "expressive",
        "Expressive",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Scale(1.0, min: 0.1, preserveAchromatic: true)),
            Param(HueRule.Offset(90), ChromaRule.Scale(0.65, min: 0.07, preserveAchromatic: true)),
            Param(HueRule.Offset(180), ChromaRule.Scale(0.8, min: 0.09, preserveAchromatic: true)),
            Param(HueRule.Offset(15), ChromaRule.Neutral(scale: 1.4)),
            Param(HueRule.Offset(15), ChromaRule.Neutral(scale: 2.2 * 1.3)))),
        EmptyExtras);

    public static PaletteVariant Neutral { get; } = new(
        "neutral",
        "Neutral",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Scale(0.6, max: 0.08, preserveAchromatic: false)),
            Param(HueRule.Offset(0), ChromaRule.Scale(0.35, max: 0.04, preserveAchromatic: false)),
            Param(HueRule.Offset(40), ChromaRule.Scale(0.45, max: 0.05, preserveAchromatic: false)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 0.8)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 2.2 * 0.8)))),
        EmptyExtras);

    public static PaletteVariant Monochrome { get; } = new(
        "monochrome",
        "Monochrome",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Fixed(0)),
            Param(HueRule.Offset(0), ChromaRule.Fixed(0)),
            Param(HueRule.Offset(0), ChromaRule.Fixed(0)),
            Param(HueRule.Offset(0), ChromaRule.Fixed(0)),
            Param(HueRule.Offset(0), ChromaRule.Fixed(0)))),
        EmptyExtras);

    public static PaletteVariant Fidelity { get; } = new(
        "fidelity",
        "Fidelity",
        new ReadOnlyDictionary<string, PaletteRoleRule>(CreateBaseRoles(
            Param(HueRule.Offset(0), ChromaRule.Scale(1.0, preserveAchromatic: false)),
            Param(HueRule.Offset(15), ChromaRule.Scale(0.5, preserveAchromatic: false)),
            Param(HueRule.Offset(30), ChromaRule.Scale(0.7, preserveAchromatic: false)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 1.0)),
            Param(HueRule.Offset(0), ChromaRule.Neutral(scale: 2.2)))),
        EmptyExtras);

    public static IReadOnlyList<PaletteVariant> All { get; } =
        [TonalSpot, Vibrant, Expressive, Neutral, Monochrome, Fidelity];

    public static PaletteVariant FromName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Variant name must be non-empty.", nameof(name));

        return name.Trim().ToLowerInvariant() switch
        {
            "tonalspot" or "tonal-spot" or "tonal_spot" => TonalSpot,
            "vibrant" => Vibrant,
            "expressive" => Expressive,
            "neutral" => Neutral,
            "monochrome" => Monochrome,
            "fidelity" => Fidelity,
            _ => throw new ArgumentOutOfRangeException(nameof(name), $"Unknown built-in PaletteVariant: '{name}'."),
        };
    }

    public static PaletteVariant Define(
        string id,
        string? name = null,
        PaletteVariant? @base = null,
        IReadOnlyDictionary<string, PaletteRoleRule>? roles = null,
        IReadOnlyDictionary<string, PaletteRoleRule>? extras = null)
    {
        if (string.IsNullOrWhiteSpace(id))
            throw new ArgumentException("Variant id must be non-empty.", nameof(id));

        var trimmedId = id.Trim();
        var resolvedName = string.IsNullOrWhiteSpace(name) ? trimmedId : name.Trim();
        var baseVariant = @base ?? TonalSpot;

        var mergedRoles = new Dictionary<string, PaletteRoleRule>(baseVariant.Roles, StringComparer.Ordinal);
        if (roles is not null)
        {
            foreach (var (key, rule) in roles)
            {
                if (!StandardRoleSet.Contains(key))
                    throw new ArgumentException($"Unknown standard role '{key}' in roles.", nameof(roles));
                ArgumentNullException.ThrowIfNull(rule);
                mergedRoles[key] = rule;
            }
        }

        var mergedExtras = new Dictionary<string, PaletteRoleRule>(baseVariant.Extras, StringComparer.Ordinal);
        if (extras is not null)
        {
            foreach (var (key, rule) in extras)
            {
                ValidateExtraKey(key);
                ArgumentNullException.ThrowIfNull(rule);
                mergedExtras[key] = rule;
            }
        }

        return new PaletteVariant(
            trimmedId,
            resolvedName,
            new ReadOnlyDictionary<string, PaletteRoleRule>(mergedRoles),
            new ReadOnlyDictionary<string, PaletteRoleRule>(mergedExtras));
    }

    public PaletteVariant Extend(
        string? id = null,
        string? name = null,
        IReadOnlyDictionary<string, PaletteRoleRulePatch>? roles = null,
        IReadOnlyDictionary<string, PaletteRoleRulePatch?>? extras = null)
    {
        var resolvedId = string.IsNullOrWhiteSpace(id) ? Id : id.Trim();
        var resolvedName = string.IsNullOrWhiteSpace(name) ? Name : name.Trim();

        var mergedRoles = new Dictionary<string, PaletteRoleRule>(Roles, StringComparer.Ordinal);
        if (roles is not null)
        {
            foreach (var (key, patch) in roles)
            {
                if (!StandardRoleSet.Contains(key))
                    throw new ArgumentException($"Unknown standard role '{key}' in roles.", nameof(roles));
                ArgumentNullException.ThrowIfNull(patch);
                mergedRoles[key] = ApplyPatch(mergedRoles[key], patch, key);
            }
        }

        var mergedExtras = new Dictionary<string, PaletteRoleRule>(Extras, StringComparer.Ordinal);
        if (extras is not null)
        {
            foreach (var (key, patch) in extras)
            {
                ValidateExtraKey(key);
                if (patch is null)
                {
                    mergedExtras.Remove(key);
                    continue;
                }

                mergedExtras[key] = mergedExtras.TryGetValue(key, out var existing)
                    ? ApplyPatch(existing, patch, key)
                    : ApplyPatch(null, patch, key);
            }
        }

        return new PaletteVariant(
            resolvedId,
            resolvedName,
            new ReadOnlyDictionary<string, PaletteRoleRule>(mergedRoles),
            new ReadOnlyDictionary<string, PaletteRoleRule>(mergedExtras));
    }

    private static PaletteRoleRule ApplyPatch(PaletteRoleRule? existing, PaletteRoleRulePatch patch, string role)
    {
        if (patch.Replacement is not null)
            return patch.Replacement;

        if (existing is { Kind: PaletteRoleRuleKind.Parametric })
        {
            var hue = patch.Hue ?? existing.Hue!;
            var chroma = patch.Chroma ?? existing.Chroma!;
            return PaletteRoleRule.Parametric(hue, chroma);
        }

        if (patch.Hue is not null && patch.Chroma is not null)
            return PaletteRoleRule.Parametric(patch.Hue, patch.Chroma);

        throw new ArgumentException(
            $"Cannot partially patch role '{role}' because it is not currently a parametric rule.",
            nameof(patch));
    }

    private static void ValidateExtraKey(string key)
    {
        if (string.IsNullOrWhiteSpace(key))
            throw new ArgumentException("Extra role key must be non-empty.", nameof(key));
        if (StandardRoleSet.Contains(key))
            throw new ArgumentException($"Extra role '{key}' conflicts with a standard palette role.", nameof(key));
    }
}
