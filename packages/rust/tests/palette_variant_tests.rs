use okyct::{
    ChromaRule, CreatePalettesOptions, CreateThemeOptions, ExportCssVariablesOptions, HueRule,
    PaletteRoleRule, PaletteRoleRulePatch, PaletteVariant, StandardPaletteKey, TonalPalettePort,
    create_palettes_from_source, create_theme, export_css_variables,
};
use std::collections::BTreeMap;

#[test]
fn built_in_variants_parse_and_generate_palettes() {
    let all = PaletteVariant::built_in_all();
    assert_eq!(all.len(), 6);
    for v in &all {
        let parsed = PaletteVariant::parse(&v.id).expect("built-in id should parse");
        assert_eq!(parsed.id, v.id);
        let palettes = create_palettes_from_source(
            "#3B82F6",
            CreatePalettesOptions {
                variant: v.clone(),
                ..Default::default()
            },
        )
        .expect("palette generation should succeed");
        assert!(palettes.extras.is_empty());
        assert!(palettes.primary.tone(40.0).is_ok());
    }
    assert!(PaletteVariant::parse("unknownVariant").is_none());
}

#[test]
fn rainbow_variant_define_extend_and_export_extras() {
    let mut roles = BTreeMap::new();
    roles.insert(
        StandardPaletteKey::Primary,
        PaletteRoleRule::Parametric {
            hue: HueRule::Fixed { hue: 210.0 },
            chroma: ChromaRule::Scale {
                factor: 1.0,
                min: Some(0.14),
                max: None,
                preserve_achromatic: true,
            },
        },
    );
    roles.insert(
        StandardPaletteKey::Secondary,
        PaletteRoleRule::Parametric {
            hue: HueRule::RelativeTo {
                role: "primary".to_string(),
                degrees: 30.0,
            },
            chroma: ChromaRule::RelativeTo {
                role: "primary".to_string(),
                factor: 0.85,
                min: Some(0.1),
                max: None,
                preserve_achromatic: true,
            },
        },
    );
    roles.insert(
        StandardPaletteKey::Error,
        PaletteRoleRule::Hex {
            hex: "#D92D20".to_string(),
            harmonize: false,
            harmonize_max_shift: 15.0,
        },
    );

    let mut extras = BTreeMap::new();
    extras.insert(
        "spark".to_string(),
        PaletteRoleRule::Parametric {
            hue: HueRule::RelativeTo {
                role: "primary".to_string(),
                degrees: 120.0,
            },
            chroma: ChromaRule::Fixed { chroma: 0.16 },
        },
    );

    let rainbow = PaletteVariant::define(
        "rainbow",
        Some("Rainbow".to_string()),
        Some(PaletteVariant::vibrant()),
        roles,
        extras,
    )
    .expect("rainbow variant should be valid");

    let mut theme_opts = CreateThemeOptions::new("#3B82F6");
    theme_opts.variant = rainbow.clone();
    let theme = create_theme(&theme_opts).expect("create_theme should succeed");
    assert_eq!(theme.variant.id, "rainbow");
    assert!((theme.palettes.primary.hue() - 210.0).abs() < 1e-6);
    assert!((theme.palettes.secondary.hue() - 240.0).abs() < 1e-6);
    let spark = theme
        .palettes
        .get_role("spark")
        .expect("spark extra role should exist");
    assert!((spark.hue() - 330.0).abs() < 1e-6);
    assert!((spark.target_chroma() - 0.16).abs() < 1e-6);

    let css_opts = ExportCssVariablesOptions {
        base: Default::default(),
        scheme_mode: Default::default(),
        palettes: Some(theme.palettes.clone()),
    };
    let css = export_css_variables(&theme.schemes.light, &theme.schemes.dark, &css_opts)
        .expect("css export should succeed");
    assert!(css.contains("--md-ref-palette-spark-40:"));

    let mut patch_roles = BTreeMap::new();
    patch_roles.insert(
        StandardPaletteKey::Primary,
        PaletteRoleRulePatch::ParametricPatch {
            hue: Some(HueRule::Fixed { hue: 260.0 }),
            chroma: None,
        },
    );
    let tuned = rainbow
        .extend(
            Some("rainbow-tuned".to_string()),
            None,
            patch_roles,
            BTreeMap::new(),
        )
        .expect("extend should succeed");
    let tuned_palettes = create_palettes_from_source(
        "#3B82F6",
        CreatePalettesOptions {
            variant: tuned,
            ..Default::default()
        },
    )
    .expect("tuned palettes should succeed");
    assert!((tuned_palettes.primary.hue() - 260.0).abs() < 1e-6);
    assert!((tuned_palettes.secondary.hue() - 290.0).abs() < 1e-6);
}

#[test]
fn cycle_detection_rejects_cyclic_role_dependencies() {
    let mut roles = BTreeMap::new();
    roles.insert(
        StandardPaletteKey::Primary,
        PaletteRoleRule::Parametric {
            hue: HueRule::RelativeTo {
                role: "secondary".to_string(),
                degrees: 15.0,
            },
            chroma: ChromaRule::Fixed { chroma: 0.15 },
        },
    );
    roles.insert(
        StandardPaletteKey::Secondary,
        PaletteRoleRule::Parametric {
            hue: HueRule::RelativeTo {
                role: "primary".to_string(),
                degrees: 15.0,
            },
            chroma: ChromaRule::Fixed { chroma: 0.12 },
        },
    );

    let cyclic = PaletteVariant::define("cyclic", None, None, roles, BTreeMap::new())
        .expect("define should succeed before resolution");
    let err = create_palettes_from_source(
        "#3B82F6",
        CreatePalettesOptions {
            variant: cyclic,
            ..Default::default()
        },
    )
    .expect_err("cyclic dependency must fail");
    assert!(
        err.to_string().contains("Cyclic role dependency detected"),
        "unexpected error: {err}"
    );
}
