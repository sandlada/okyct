namespace Sandlada.Okyct.Ports.Inbound;

public enum ChromaRuleMode
{
    Scale,
    Fixed,
    Neutral,
    RelativeTo,
}

public enum NeutralReferenceHue
{
    Seed,
    Self,
}

public sealed record ChromaRule
{
    public ChromaRuleMode Mode { get; }
    public double Factor { get; }
    public double? Min { get; }
    public double? Max { get; }
    public bool PreserveAchromatic { get; }
    public double Chroma { get; }
    public double ScaleValue { get; }
    public double WarmBase { get; }
    public double CoolBase { get; }
    public NeutralReferenceHue ReferenceHue { get; }
    public string? Role { get; }

    private ChromaRule(
        ChromaRuleMode mode,
        double factor,
        double? min,
        double? max,
        bool preserveAchromatic,
        double chroma,
        double scaleValue,
        double warmBase,
        double coolBase,
        NeutralReferenceHue referenceHue,
        string? role)
    {
        Mode = mode;
        Factor = factor;
        Min = min;
        Max = max;
        PreserveAchromatic = preserveAchromatic;
        Chroma = chroma;
        ScaleValue = scaleValue;
        WarmBase = warmBase;
        CoolBase = coolBase;
        ReferenceHue = referenceHue;
        Role = role;
    }

    public static ChromaRule Scale(double factor = 1.0, double? min = null, double? max = null, bool preserveAchromatic = true)
    {
        ValidateScaleArgs(factor, min, max);
        return new ChromaRule(ChromaRuleMode.Scale, factor, min, max, preserveAchromatic, 0, 1, 0.012, 0.014, NeutralReferenceHue.Seed, null);
    }

    public static ChromaRule Fixed(double chroma)
    {
        if (!double.IsFinite(chroma) || chroma < 0)
            throw new ArgumentOutOfRangeException(nameof(chroma), "Fixed chroma must be finite and >= 0.");
        return new ChromaRule(ChromaRuleMode.Fixed, 1, null, null, false, chroma, 1, 0.012, 0.014, NeutralReferenceHue.Seed, null);
    }

    public static ChromaRule Neutral(
        double scale = 1.0,
        double warmBase = 0.012,
        double coolBase = 0.014,
        NeutralReferenceHue referenceHue = NeutralReferenceHue.Seed)
    {
        if (!double.IsFinite(scale) || scale < 0)
            throw new ArgumentOutOfRangeException(nameof(scale), "Neutral scale must be finite and >= 0.");
        if (!double.IsFinite(warmBase) || warmBase < 0)
            throw new ArgumentOutOfRangeException(nameof(warmBase), "Neutral warmBase must be finite and >= 0.");
        if (!double.IsFinite(coolBase) || coolBase < 0)
            throw new ArgumentOutOfRangeException(nameof(coolBase), "Neutral coolBase must be finite and >= 0.");
        return new ChromaRule(ChromaRuleMode.Neutral, 1, null, null, false, 0, scale, warmBase, coolBase, referenceHue, null);
    }

    public static ChromaRule RelativeTo(
        string role,
        double factor = 1.0,
        double? min = null,
        double? max = null,
        bool preserveAchromatic = true)
    {
        if (string.IsNullOrWhiteSpace(role))
            throw new ArgumentException("RelativeTo role must be non-empty.", nameof(role));
        ValidateScaleArgs(factor, min, max);
        return new ChromaRule(ChromaRuleMode.RelativeTo, factor, min, max, preserveAchromatic, 0, 1, 0.012, 0.014, NeutralReferenceHue.Seed, role);
    }

    private static void ValidateScaleArgs(double factor, double? min, double? max)
    {
        if (!double.IsFinite(factor) || factor < 0)
            throw new ArgumentOutOfRangeException(nameof(factor), "Chroma factor must be finite and >= 0.");
        if (min is { } minVal && (!double.IsFinite(minVal) || minVal < 0))
            throw new ArgumentOutOfRangeException(nameof(min), "Chroma min must be finite and >= 0.");
        if (max is { } maxVal && (!double.IsFinite(maxVal) || maxVal < 0))
            throw new ArgumentOutOfRangeException(nameof(max), "Chroma max must be finite and >= 0.");
        if (min is { } lo && max is { } hi && lo > hi)
            throw new ArgumentException("Chroma min cannot exceed max.");
    }
}
