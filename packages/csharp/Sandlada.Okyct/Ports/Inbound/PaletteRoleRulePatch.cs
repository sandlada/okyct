namespace Sandlada.Okyct.Ports.Inbound;

public sealed record PaletteRoleRulePatch(
    PaletteRoleRule? Replacement = null,
    HueRule? Hue = null,
    ChromaRule? Chroma = null)
{
    public static implicit operator PaletteRoleRulePatch(PaletteRoleRule rule) => new(Replacement: rule);
}
