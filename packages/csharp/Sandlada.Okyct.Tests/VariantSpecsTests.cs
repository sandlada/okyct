using Sandlada.Okyct.Adapters;
using Sandlada.Okyct.Application;
using Sandlada.Okyct.Ports.Inbound;
using Sandlada.Okyct.Ports.Outbound;

namespace Sandlada.Okyct.Tests;

public sealed class VariantSpecsTests
{
    [Test]
    public async Task BuiltInPresets_AllAndFromName_ResolveCorrectly()
    {
        await Assert.That(PaletteVariant.All.Count).IsEqualTo(6);
        await Assert.That(PaletteVariant.FromName("tonalSpot")).IsSameReferenceAs(PaletteVariant.TonalSpot);
        await Assert.That(PaletteVariant.FromName("tonal-spot")).IsSameReferenceAs(PaletteVariant.TonalSpot);
        await Assert.That(PaletteVariant.FromName("Vibrant")).IsSameReferenceAs(PaletteVariant.Vibrant);
        await Assert.That(PaletteVariant.FromName("expressive")).IsSameReferenceAs(PaletteVariant.Expressive);
        await Assert.That(PaletteVariant.FromName("neutral")).IsSameReferenceAs(PaletteVariant.Neutral);
        await Assert.That(PaletteVariant.FromName("monochrome")).IsSameReferenceAs(PaletteVariant.Monochrome);
        await Assert.That(PaletteVariant.FromName("fidelity")).IsSameReferenceAs(PaletteVariant.Fidelity);

        await Assert.That(() => PaletteVariant.FromName("unknown")).Throws<ArgumentOutOfRangeException>();
    }

    [Test]
    public async Task RainbowScenario_ResolvesFixedRelativeToAndExtras()
    {
        var pinnedOceanBlue = PaletteRoleRule.Parametric(
            HueRule.Fixed(210),
            ChromaRule.Scale(1.0, min: 0.14));

        var rainbow = PaletteVariant.Define(
            id: "rainbow",
            name: "Rainbow",
            @base: PaletteVariant.Vibrant,
            roles: new Dictionary<string, PaletteRoleRule>
            {
                ["primary"] = pinnedOceanBlue,
                ["secondary"] = PaletteRoleRule.Parametric(
                    HueRule.RelativeTo("primary", 30),
                    ChromaRule.RelativeTo("primary", 0.85, min: 0.1)),
                ["tertiary"] = PaletteRoleRule.Parametric(
                    HueRule.RelativeTo("primary", -60),
                    ChromaRule.RelativeTo("primary", 0.9, min: 0.11)),
                ["error"] = PaletteRoleRule.FromHex("#D92D20", harmonize: false),
            },
            extras: new Dictionary<string, PaletteRoleRule>
            {
                ["spark"] = PaletteRoleRule.Parametric(
                    HueRule.RelativeTo("primary", 120),
                    ChromaRule.Fixed(0.16)),
            });

        var theme = ThemeFactory.CreateTheme(new CreateThemeOptions("#3B82F6", Variant: rainbow));
        await Assert.That(theme.Variant.Id).IsEqualTo("rainbow");
        await Assert.That(theme.Palettes.Get("spark")).IsNotNull();
        await Assert.That(theme.Palettes.Get("spark")).IsEqualTo(theme.Palettes.Extras["spark"]);

        var coords = VariantResolver.Resolve("#3B82F6", rainbow);
        await Assert.That(coords.Roles["primary"].Hue).IsEqualTo(210).Within(1e-6);
        await Assert.That(coords.Roles["secondary"].Hue).IsEqualTo(240).Within(1e-6);
        await Assert.That(coords.Roles["tertiary"].Hue).IsEqualTo(150).Within(1e-6);
        await Assert.That(coords.Roles["spark"].Hue).IsEqualTo(330).Within(1e-6);
        await Assert.That(coords.Roles["spark"].Chroma).IsEqualTo(0.16).Within(1e-6);

        var css = theme.Export(TokenExportFormat.Css);
        await Assert.That(css).Contains("--md-ref-palette-spark-40:");
        await Assert.That(css).Contains("--md-ref-palette-spark-90:");
    }

    [Test]
    public async Task ExtendVariant_PartialPatchAndRemoveExtra_Works()
    {
        var withExtra = PaletteVariant.Define(
            id: "base-with-extra",
            extras: new Dictionary<string, PaletteRoleRule>
            {
                ["spark"] = PaletteRoleRule.Parametric(HueRule.Offset(90), ChromaRule.Fixed(0.15)),
            });

        var extended = withExtra.Extend(
            id: "extended",
            roles: new Dictionary<string, PaletteRoleRulePatch>
            {
                ["primary"] = new PaletteRoleRulePatch(Hue: HueRule.Fixed(260)),
            },
            extras: new Dictionary<string, PaletteRoleRulePatch?>
            {
                ["spark"] = null,
            });

        await Assert.That(extended.Id).IsEqualTo("extended");
        await Assert.That(extended.Roles["primary"].Hue!.Mode).IsEqualTo(HueRuleMode.Fixed);
        await Assert.That(extended.Roles["primary"].Hue!.Hue).IsEqualTo(260);
        await Assert.That(extended.Extras.ContainsKey("spark")).IsFalse();
    }

    [Test]
    public async Task VariantResolver_DetectsCircularDependency()
    {
        var cyclic = PaletteVariant.Define(
            id: "cyclic",
            roles: new Dictionary<string, PaletteRoleRule>
            {
                ["primary"] = PaletteRoleRule.Parametric(
                    HueRule.RelativeTo("secondary", 10),
                    ChromaRule.Fixed(0.12)),
                ["secondary"] = PaletteRoleRule.Parametric(
                    HueRule.RelativeTo("primary", 20),
                    ChromaRule.Fixed(0.12)),
            });

        var ex = await Assert.That(() => VariantResolver.Resolve("#3B82F6", cyclic)).Throws<InvalidOperationException>();
        await Assert.That(ex!.Message).Contains("Circular dependency");
        await Assert.That(ex.Message).Contains("primary");
        await Assert.That(ex.Message).Contains("secondary");
    }
}
