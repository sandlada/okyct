namespace Sandlada.Okyct.Ports.Inbound;

public enum PaletteRoleRuleKind
{
    Parametric,
    Hex,
}

public sealed record PaletteRoleRule
{
    public PaletteRoleRuleKind Kind { get; }
    public HueRule? Hue { get; }
    public ChromaRule? Chroma { get; }
    public string? Hex { get; }
    public bool Harmonize { get; }
    public double HarmonizeMaxShift { get; }

    private PaletteRoleRule(
        PaletteRoleRuleKind kind,
        HueRule? hue,
        ChromaRule? chroma,
        string? hex,
        bool harmonize,
        double harmonizeMaxShift)
    {
        Kind = kind;
        Hue = hue;
        Chroma = chroma;
        Hex = hex;
        Harmonize = harmonize;
        HarmonizeMaxShift = harmonizeMaxShift;
    }

    public static PaletteRoleRule Parametric(HueRule hue, ChromaRule chroma)
    {
        ArgumentNullException.ThrowIfNull(hue);
        ArgumentNullException.ThrowIfNull(chroma);
        return new PaletteRoleRule(PaletteRoleRuleKind.Parametric, hue, chroma, null, false, 0);
    }

    public static PaletteRoleRule FromHex(string hex, bool harmonize = true, double harmonizeMaxShift = 18)
    {
        if (string.IsNullOrWhiteSpace(hex))
            throw new ArgumentException("Hex color must be non-empty.", nameof(hex));
        if (!double.IsFinite(harmonizeMaxShift) || harmonizeMaxShift < 0)
            throw new ArgumentOutOfRangeException(nameof(harmonizeMaxShift), "harmonizeMaxShift must be finite and >= 0.");
        return new PaletteRoleRule(PaletteRoleRuleKind.Hex, null, null, hex, harmonize, harmonizeMaxShift);
    }
}
