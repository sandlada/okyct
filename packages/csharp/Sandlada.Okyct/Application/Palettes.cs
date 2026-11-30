using Sandlada.Okyct.Domain.Models;
using Sandlada.Okyct.Ports.Inbound;
using static Sandlada.Okyct.Domain.Services.ColorScience;

namespace Sandlada.Okyct.Application;

public static class Palettes
{
    public static PaletteSet<TonalPalette> CreatePalettesFromSource(string sourceHex, CreatePalettesOptions? options = null)
    {
        options ??= new();
        var resolved = VariantResolver.Resolve(sourceHex, options.Variant, options.HarmonizeSemantics);

        TonalPalette PaletteFor(string role)
        {
            var coord = resolved.Roles[role];
            return new TonalPalette(coord.Hue, coord.Chroma, options);
        }

        var extras = new Dictionary<string, TonalPalette>(StringComparer.Ordinal);
        foreach (var (role, coord) in resolved.Roles)
        {
            if (coord.IsExtra)
                extras[role] = new TonalPalette(coord.Hue, coord.Chroma, options);
        }

        return new PaletteSet<TonalPalette>(
            PaletteFor("primary"),
            PaletteFor("secondary"),
            PaletteFor("tertiary"),
            PaletteFor("neutral"),
            PaletteFor("neutralVariant"),
            PaletteFor("error"),
            PaletteFor("warning"),
            PaletteFor("success"),
            PaletteFor("info"),
            extras);
    }

    public static bool IsWarmHue(double hue)
    {
        if (!double.IsFinite(hue)) throw new ArgumentOutOfRangeException(nameof(hue));
        var normalized = ((hue % 360) + 360) % 360;
        return normalized is >= 20 and <= 110 or >= 340;
    }

    public static string HarmonizeHex(string designHex, string sourceHex, double maxShiftAngle = 18)
    {
        if (!double.IsFinite(maxShiftAngle) || maxShiftAngle < 0)
            throw new ArgumentOutOfRangeException(nameof(maxShiftAngle));

        var design = HexToOkyct(designHex);
        var source = HexToOkyct(sourceHex);
        var weight = Smoothstep(0.005, 0.035, source.C);
        if (weight <= 0) return designHex;

        var difference = ((source.H - design.H + 180) % 360) - 180;
        if (difference < -180) difference += 360;
        if (Math.Abs(difference) >= 120) return designHex;

        var shift = Math.Sign(difference) * Math.Min(Math.Abs(difference) * 0.45, maxShiftAngle) * weight;
        var hue = (design.H + shift + 360) % 360;
        var maxOld = FindMaxChromaForTone(design.H, design.T);
        var maxNew = FindMaxChromaForTone(hue, design.T);
        var chroma = maxOld > 1e-4 ? Math.Min(design.C, design.C * (maxNew / maxOld)) : design.C;
        return OkyctToHex(new OkyctColor(hue, chroma, design.T));
    }

    internal static double Smoothstep(double edge0, double edge1, double value)
    {
        var t = Math.Clamp((value - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    }
}
