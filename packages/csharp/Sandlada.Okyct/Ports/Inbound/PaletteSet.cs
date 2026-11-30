using System.Collections.ObjectModel;
using Sandlada.Okyct.Domain.Models;

namespace Sandlada.Okyct.Ports.Inbound;

public sealed record PaletteSet<T>(
    T Primary, T Secondary, T Tertiary, T Neutral, T NeutralVariant,
    T Error, T Warning, T Success, T Info,
    IReadOnlyDictionary<string, T>? Extras = null) where T : ITonalPalettePort
{
    private static readonly IReadOnlyDictionary<string, T> EmptyExtras =
        new ReadOnlyDictionary<string, T>(new Dictionary<string, T>(StringComparer.Ordinal));

    public IReadOnlyDictionary<string, T> Extras { get; init; } = Extras ?? EmptyExtras;

    public T? Get(string role)
    {
        if (string.IsNullOrWhiteSpace(role)) return default;
        return role switch
        {
            "primary" => Primary,
            "secondary" => Secondary,
            "tertiary" => Tertiary,
            "neutral" => Neutral,
            "neutralVariant" => NeutralVariant,
            "error" => Error,
            "warning" => Warning,
            "success" => Success,
            "info" => Info,
            _ => Extras.TryGetValue(role, out var extra) ? extra : default,
        };
    }
}
