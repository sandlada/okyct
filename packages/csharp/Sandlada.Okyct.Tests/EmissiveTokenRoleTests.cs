using Sandlada.Okyct.Adapters;
using Sandlada.Okyct.Ports.Inbound;

namespace Sandlada.Okyct.Tests;

public sealed class EmissiveTokenRoleTests
{
    [Test]
    public async Task MicroOledAntiFringingClassifiesRolesFromTheSchemeMap()
    {
        var physics = new DisplayPhysics();
        var options = new EmissiveSchemeOptions(EmissivePanelType.MicroOledXr, AntiFringing: true);
        var accent = physics.ApplyEmissiveProfileToTokenHex("primary", "#FF0000", options);

        await Assert.That(accent).IsEqualTo("#ee392b");
        foreach (var key in new[] { "secondary", "primaryContainer", "primary-container", "brandBlue" })
            await Assert.That(physics.ApplyEmissiveProfileToTokenHex(key, "#FF0000", options)).IsEqualTo(accent);

        foreach (var key in new[]
        {
            "onPrimary", "surfaceContainer", "onBrand", "on-brand", "brandSurface",
            "outline", "outlineVariant", "outline-variant"
        })
            await Assert.That(physics.ApplyEmissiveProfileToTokenHex(key, "#FF0000", options)).IsEqualTo("#ff0000");
    }
}
