using System.Collections.ObjectModel;
using Sandlada.Okyct.Ports.Inbound;
using static Sandlada.Okyct.Domain.Services.ColorScience;

namespace Sandlada.Okyct.Application;

public static class VariantResolver
{
    public static ResolvedVariantCoordinates Resolve(
        string sourceHex,
        PaletteVariant? variant = null,
        bool harmonizeSemantics = true)
    {
        var resolvedVariant = variant ?? PaletteVariant.TonalSpot;
        var seed = HexToOkyct(sourceHex);

        var allRules = new Dictionary<string, (PaletteRoleRule Rule, bool IsExtra)>(StringComparer.Ordinal);
        foreach (var (key, rule) in resolvedVariant.Roles)
            allRules[key] = (rule, false);
        foreach (var (key, rule) in resolvedVariant.Extras)
            allRules[key] = (rule, true);

        var states = new Dictionary<string, int>(StringComparer.Ordinal);
        var resolved = new Dictionary<string, ResolvedRoleCoordinate>(StringComparer.Ordinal);
        var path = new List<string>();

        void Visit(string role)
        {
            var state = states.GetValueOrDefault(role, 0);
            if (state == 2) return;
            if (state == 1)
            {
                var startIdx = path.IndexOf(role);
                var cycle = path.Skip(startIdx).Append(role);
                throw new InvalidOperationException(
                    $"Circular dependency detected in PaletteVariant '{resolvedVariant.Id}': {string.Join(" -> ", cycle)}");
            }

            states[role] = 1;
            path.Add(role);

            var (rule, isExtra) = allRules[role];
            string? hueDep = null;
            string? chromaDep = null;

            if (rule.Kind == PaletteRoleRuleKind.Parametric)
            {
                if (rule.Hue!.Mode == HueRuleMode.RelativeTo)
                {
                    hueDep = rule.Hue.Role!;
                    if (!allRules.ContainsKey(hueDep))
                        throw new ArgumentException($"Role '{role}' references unknown hue dependency '{hueDep}'.");
                    Visit(hueDep);
                }

                if (rule.Chroma!.Mode == ChromaRuleMode.RelativeTo)
                {
                    chromaDep = rule.Chroma.Role!;
                    if (!allRules.ContainsKey(chromaDep))
                        throw new ArgumentException($"Role '{role}' references unknown chroma dependency '{chromaDep}'.");
                    Visit(chromaDep);
                }
            }

            path.RemoveAt(path.Count - 1);
            states[role] = 2;

            resolved[role] = EvaluateRule(role, rule, isExtra, hueDep, chromaDep, seed, sourceHex, harmonizeSemantics, resolved);
        }

        foreach (var role in allRules.Keys)
            Visit(role);

        return new ResolvedVariantCoordinates(
            resolvedVariant.Id,
            resolvedVariant.Name,
            seed.H,
            seed.C,
            new ReadOnlyDictionary<string, ResolvedRoleCoordinate>(resolved));
    }

    private static ResolvedRoleCoordinate EvaluateRule(
        string role,
        PaletteRoleRule rule,
        bool isExtra,
        string? hueDep,
        string? chromaDep,
        Domain.Models.OkyctColor seed,
        string sourceHex,
        bool harmonizeSemantics,
        IReadOnlyDictionary<string, ResolvedRoleCoordinate> resolved)
    {
        if (rule.Kind == PaletteRoleRuleKind.Hex)
        {
            var hex = harmonizeSemantics && rule.Harmonize
                ? Palettes.HarmonizeHex(rule.Hex!, sourceHex, rule.HarmonizeMaxShift)
                : rule.Hex!;
            var color = HexToOkyct(hex);
            return new ResolvedRoleCoordinate(role, color.H, color.C, isExtra, PaletteRoleRuleKind.Hex);
        }

        var hueRule = rule.Hue!;
        var hue = hueRule.Mode switch
        {
            HueRuleMode.Offset => NormalizeHue(seed.H + hueRule.Degrees),
            HueRuleMode.Fixed => NormalizeHue(hueRule.Hue),
            HueRuleMode.RelativeTo => NormalizeHue(resolved[hueRule.Role!].Hue + hueRule.Degrees),
            _ => throw new ArgumentOutOfRangeException(nameof(rule)),
        };

        var chromaRule = rule.Chroma!;
        var chroma = chromaRule.Mode switch
        {
            ChromaRuleMode.Scale => ApplyScale(seed.C, chromaRule),
            ChromaRuleMode.Fixed => chromaRule.Chroma,
            ChromaRuleMode.Neutral =>
                (Palettes.IsWarmHue(chromaRule.ReferenceHue == NeutralReferenceHue.Self ? hue : seed.H)
                    ? chromaRule.WarmBase
                    : chromaRule.CoolBase) * chromaRule.ScaleValue,
            ChromaRuleMode.RelativeTo => ApplyScale(resolved[chromaRule.Role!].Chroma, chromaRule),
            _ => throw new ArgumentOutOfRangeException(nameof(rule)),
        };

        return new ResolvedRoleCoordinate(
            role,
            hue,
            chroma,
            isExtra,
            PaletteRoleRuleKind.Parametric,
            hueDep,
            chromaDep);
    }

    private static double ApplyScale(double baseChroma, ChromaRule rule)
    {
        if (rule.PreserveAchromatic && baseChroma == 0) return 0;
        var value = baseChroma * rule.Factor;
        if (rule.Min is { } min) value = Math.Max(min, value);
        if (rule.Max is { } max) value = Math.Min(max, value);
        return value;
    }

    private static double NormalizeHue(double hue) => ((hue % 360) + 360) % 360;
}
