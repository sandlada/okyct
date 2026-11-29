using System.Text;
using Sandlada.Okyct.Ports.Inbound;
using static Sandlada.Okyct.Domain.Services.ColorScience;

namespace Sandlada.Okyct.Application;

public static partial class DynamicSchemes
{
    internal static SchemeRoleKind? LookupSchemeTokenRoleKind(string key)
    {
        if (Roles.TryGetValue(key, out var direct)) return direct.Kind;
        var camel = ToCamelCaseTokenKey(key);
        if (!string.Equals(camel, key, StringComparison.Ordinal) && Roles.TryGetValue(camel, out var mapped))
            return mapped.Kind;
        return null;
    }

    private static string ToCamelCaseTokenKey(string key)
    {
        var trimmed = TrimAsciiWhitespace(key);
        var start = 0;
        while (start < trimmed.Length && trimmed[start] == '-') start++;
        var words = SplitTokenWords(trimmed.AsSpan(start));
        if (words.Count == 0) return "";
        var builder = new StringBuilder(trimmed.Length);
        builder.Append(words[0].ToLowerInvariant());
        for (var i = 1; i < words.Count; i++)
        {
            var word = words[i];
            builder.Append(char.ToUpperInvariant(word[0]));
            if (word.Length > 1) builder.Append(word[1..].ToLowerInvariant());
        }
        return builder.ToString();
    }

    private static List<string> SplitTokenWords(ReadOnlySpan<char> input)
    {
        var spaced = new StringBuilder(input.Length + 8);
        for (var i = 0; i < input.Length; i++)
        {
            var ch = input[i];
            if (i > 0)
            {
                var prev = input[i - 1];
                var next = i + 1 < input.Length ? input[i + 1] : '\0';
                var camelBoundary = (IsAsciiLower(prev) || IsAsciiDigit(prev)) && IsAsciiUpper(ch);
                var acronymBoundary = IsAsciiUpper(prev) && IsAsciiUpper(ch) && IsAsciiLower(next);
                if (camelBoundary || acronymBoundary) spaced.Append(' ');
            }
            spaced.Append(ch);
        }

        var words = new List<string>();
        var current = new StringBuilder();
        foreach (var ch in spaced.ToString())
        {
            if (IsTokenSeparator(ch))
            {
                if (current.Length == 0) continue;
                words.Add(current.ToString());
                current.Clear();
            }
            else
            {
                current.Append(ch);
            }
        }
        if (current.Length > 0) words.Add(current.ToString());
        return words;
    }

    private static bool IsAsciiUpper(char ch) => ch is >= 'A' and <= 'Z';
    private static bool IsAsciiLower(char ch) => ch is >= 'a' and <= 'z';
    private static bool IsAsciiDigit(char ch) => ch is >= '0' and <= '9';

    private static bool IsTokenSeparator(char ch) =>
        ch is '-' or '_' or ' ' or '\t' or '\n' or '\r' or '\f';
}
