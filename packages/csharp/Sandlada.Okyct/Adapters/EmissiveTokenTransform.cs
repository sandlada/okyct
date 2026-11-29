using Sandlada.Okyct.Application;
using Sandlada.Okyct.Ports.Inbound;
using static Sandlada.Okyct.Domain.Services.ColorScience;

namespace Sandlada.Okyct.Adapters;

public sealed partial class DisplayPhysics
{
    public string ApplyEmissiveProfileToTokenHex(string key, string hex, EmissiveSchemeOptions options)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(hex);
        var spec = GetPanelSpec(options.Profile);
        if (!TokenOperators.HexPattern().IsMatch(TrimAsciiWhitespace(hex.AsSpan()))) return hex;

        var name = key.ToLowerInvariant();
        var color = HexToOkyct(hex);
        var tone = color.T;
        var floors = spec.DarkSurfaceTones;
        if (tone <= 28 && (name.Contains("surface") || name.Contains("background")))
        {
            tone = name.Contains("lowest") ? floors.Lowest : name.Contains("low") ? floors.Low :
                name.Contains("highest") ? floors.Highest : name.Contains("high") ? floors.High :
                name.Contains("bright") ? floors.Bright : name.Contains("container") ? floors.Container : floors.Surface;
        }
        else if (tone > spec.LightPeakToneCap)
        {
            tone = spec.LightPeakToneCap;
        }

        var output = tone == 0 ? "#000000" : OkyctToHex(color with { T = tone });
        if (options.BurnInGuard) output = ApplyBlueBurnInGuard(output);
        if (options.AntiFringing)
            output = ApplySubpixelEdgeCompensation(output, options.Profile, ClassifyEmissiveTokenRole(key));
        return output;
    }

    private static SchemeRoleKind ClassifyEmissiveTokenRole(string key)
    {
        if (DynamicSchemes.LookupSchemeTokenRoleKind(key) is { } known) return known;
        if (IsOnPrefixForeground(key)) return SchemeRoleKind.Foreground;
        var lower = key.ToLowerInvariant();
        if (lower.Contains("surface") || lower.Contains("background")) return SchemeRoleKind.Surface;
        return SchemeRoleKind.Accent;
    }

    private static bool IsOnPrefixForeground(string key)
    {
        if (key.Length >= 3 && key.StartsWith("on", StringComparison.Ordinal) && key[2] is >= 'A' and <= 'Z')
            return true;
        return key.StartsWith("on-", StringComparison.OrdinalIgnoreCase)
            || key.StartsWith("on_", StringComparison.OrdinalIgnoreCase);
    }
}
