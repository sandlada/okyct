use super::resolve_variant::resolve_palette_variant;
use super::tonal_palette::TonalPalette;
use crate::domain::models::OkyctError;
use crate::ports::inbound::{
    CreatePalettesOptions, PaletteSet, StandardPaletteKey, TonalPaletteOptions,
};
use std::collections::BTreeMap;

pub fn create_palettes_from_source(
    source_hex: &str,
    options: CreatePalettesOptions,
) -> Result<PaletteSet<TonalPalette>, OkyctError> {
    let palette_opts = TonalPaletteOptions {
        gamut: options.gamut,
        hk_compensation: options.hk_compensation,
        soft_knee: options.soft_knee,
        max_cache_size: options.max_cache_size,
    };

    let resolved =
        resolve_palette_variant(source_hex, &options.variant, options.harmonize_semantics)?;

    let make_palette = |key: StandardPaletteKey| -> Result<TonalPalette, OkyctError> {
        let coord = resolved.roles.get(&key).ok_or_else(|| {
            OkyctError::new(format!(
                "Resolved variant missing standard role '{}'",
                key.as_str()
            ))
        })?;
        TonalPalette::new(coord.hue, coord.chroma, palette_opts)
    };

    let mut extras = BTreeMap::new();
    for (extra_name, coord) in &resolved.extras {
        extras.insert(
            extra_name.clone(),
            TonalPalette::new(coord.hue, coord.chroma, palette_opts)?,
        );
    }

    Ok(PaletteSet {
        primary: make_palette(StandardPaletteKey::Primary)?,
        secondary: make_palette(StandardPaletteKey::Secondary)?,
        tertiary: make_palette(StandardPaletteKey::Tertiary)?,
        neutral: make_palette(StandardPaletteKey::Neutral)?,
        neutral_variant: make_palette(StandardPaletteKey::NeutralVariant)?,
        error: make_palette(StandardPaletteKey::Error)?,
        warning: make_palette(StandardPaletteKey::Warning)?,
        success: make_palette(StandardPaletteKey::Success)?,
        info: make_palette(StandardPaletteKey::Info)?,
        extras,
    })
}

#[cfg(test)]
mod tests {
    use super::create_palettes_from_source;
    use crate::ports::inbound::{CreatePalettesOptions, PaletteVariant, TonalPalettePort};

    fn assert_accent_chroma_zero(seed: &str, variant: PaletteVariant) {
        let palettes = create_palettes_from_source(
            seed,
            CreatePalettesOptions {
                variant: variant.clone(),
                ..Default::default()
            },
        )
        .unwrap();

        assert!(
            palettes.primary.target_chroma() <= 1e-6,
            "expected primary chroma 0 for {seed} / {}, got {}",
            variant.id,
            palettes.primary.target_chroma()
        );
        assert!(
            palettes.secondary.target_chroma() <= 1e-6,
            "expected secondary chroma 0 for {seed} / {}, got {}",
            variant.id,
            palettes.secondary.target_chroma()
        );
        assert!(
            palettes.tertiary.target_chroma() <= 1e-6,
            "expected tertiary chroma 0 for {seed} / {}, got {}",
            variant.id,
            palettes.tertiary.target_chroma()
        );
    }

    #[test]
    fn achromatic_seeds_do_not_lift_chroma_along_hue_zero() {
        for seed in ["#000000", "#FFFFFF", "#808080"] {
            for variant in [
                PaletteVariant::fidelity(),
                PaletteVariant::tonal_spot(),
                PaletteVariant::vibrant(),
                PaletteVariant::expressive(),
                PaletteVariant::neutral(),
            ] {
                assert_accent_chroma_zero(seed, variant);
            }
        }
    }
}
