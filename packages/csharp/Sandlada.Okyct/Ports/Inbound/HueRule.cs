namespace Sandlada.Okyct.Ports.Inbound;

public enum HueRuleMode
{
    Offset,
    Fixed,
    RelativeTo,
}

public sealed record HueRule
{
    public HueRuleMode Mode { get; }
    public double Degrees { get; }
    public double Hue { get; }
    public string? Role { get; }

    private HueRule(HueRuleMode mode, double degrees, double hue, string? role)
    {
        Mode = mode;
        Degrees = degrees;
        Hue = hue;
        Role = role;
    }

    public static HueRule Offset(double degrees = 0)
    {
        if (!double.IsFinite(degrees))
            throw new ArgumentOutOfRangeException(nameof(degrees), "Hue offset degrees must be finite.");
        return new HueRule(HueRuleMode.Offset, degrees, 0, null);
    }

    public static HueRule Fixed(double hue)
    {
        if (!double.IsFinite(hue))
            throw new ArgumentOutOfRangeException(nameof(hue), "Fixed hue must be finite.");
        return new HueRule(HueRuleMode.Fixed, 0, hue, null);
    }

    public static HueRule RelativeTo(string role, double degrees = 0)
    {
        if (string.IsNullOrWhiteSpace(role))
            throw new ArgumentException("RelativeTo role must be non-empty.", nameof(role));
        if (!double.IsFinite(degrees))
            throw new ArgumentOutOfRangeException(nameof(degrees), "Hue relativeTo degrees must be finite.");
        return new HueRule(HueRuleMode.RelativeTo, degrees, 0, role);
    }
}
