using Sandlada.Okyct.Adapters;
using Sandlada.Okyct.Application;
using Sandlada.Okyct.Domain.Services;
using Sandlada.Okyct.Ports.Inbound;

namespace Sandlada.Okyct.Tests;

public sealed class SchemeContrastClosureTests
{
    [Test]
    public async Task OutlineVariantStaysDecorativeAndOutsideTheContrastClosure()
    {
        var palettes = Palettes.CreatePalettesFromSource("#2563EB");
        var scheme = DynamicSchemes.BuildDynamicSchemeWithPhysics(
            palettes,
            new BuildDynamicSchemeOptions(ThemeMode.Light, 0),
            new DisplayPhysics());
        var items = DynamicSchemes.AuditSchemeContrast(scheme);
        await Assert.That(items.Any(item => item.FgRole == "outlineVariant")).IsFalse();
        var ratio = ColorScience.GetContrastRatio(scheme["outlineVariant"], scheme["surface"]);
        await Assert.That(ratio < 3).IsTrue();
    }
}
