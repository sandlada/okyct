using Sandlada.Okyct.Domain.Models;
using static Sandlada.Okyct.Domain.Services.ColorScience;

namespace Sandlada.Okyct.Tests;

public sealed class OkyctToHexTests
{
    [Test]
    public async Task DisplayP3IsRejectedBeforeConversion()
    {
        var error = Assert.Throws<ArgumentException>(() =>
            OkyctToHex(
                new OkyctColor(double.NaN, 0.2, 50),
                new ColorConversionOptions(GamutTarget.DisplayP3)));
        await Assert.That(error!.Message).Contains("okyctToDisplayP3Css");
    }
}
