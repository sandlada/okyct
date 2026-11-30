namespace Sandlada.Okyct.Domain.Models;

/// <summary>sRGB or linear RGB channels, each in [0, 1]. The conversion function decides which.</summary>
public readonly record struct Rgb(double R, double G, double B);
