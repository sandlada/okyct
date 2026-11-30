using Sandlada.Okyct.Application;
using Sandlada.Okyct.Domain.Services;
using Sandlada.Okyct.Ports.Inbound;

namespace Sandlada.Okyct.Tests;

public sealed class AchromaticSeedPaletteTests
{
    [Test]
    public async Task BlackWhiteAndGrayKeepAccentChromaAtZero()
    {
        string[] seeds = ["#808080", "#000000", "#FFFFFF"];
        PaletteVariant[] variants =
        [
            PaletteVariant.Fidelity,
            PaletteVariant.TonalSpot,
            PaletteVariant.Vibrant,
            PaletteVariant.Expressive,
            PaletteVariant.Neutral,
        ];

        foreach (var seed in seeds)
        {
            foreach (var variant in variants)
            {
                var palettes = Palettes.CreatePalettesFromSource(seed, new CreatePalettesOptions(variant));
                await Assert.That(palettes.Primary.TargetChroma).IsEqualTo(0);
                await Assert.That(palettes.Secondary.TargetChroma).IsEqualTo(0);
                await Assert.That(palettes.Tertiary.TargetChroma).IsEqualTo(0);
            }

            var tonal = Palettes.CreatePalettesFromSource(seed);
            await Assert.That(tonal.Neutral.TargetChroma).IsEqualTo(0.014);
            var primaryHex = tonal.Primary.Tone(40);
            await Assert.That(primaryHex[1..3]).IsEqualTo(primaryHex[3..5]);
            await Assert.That(primaryHex[3..5]).IsEqualTo(primaryHex[5..7]);
        }

        var blue = Palettes.CreatePalettesFromSource("#2563EB");
        await Assert.That(blue.Primary.TargetChroma).IsGreaterThanOrEqualTo(0.09);
        await Assert.That(blue.Primary.TargetChroma).IsLessThanOrEqualTo(0.18);

        var faithful = Palettes.CreatePalettesFromSource("#2563EB", new CreatePalettesOptions(PaletteVariant.Fidelity));
        await Assert.That(faithful.Primary.TargetChroma).IsEqualTo(ColorScience.HexToOkyct("#2563EB").C);
    }
}
