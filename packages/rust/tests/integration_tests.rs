use okyct::{
    AmbientSurround, BuildDynamicSchemeOptions, BuildSchemeOptions, ColorConversionOptions,
    CreatePalettesOptions, CreateThemeOptions, CssColorFormat, CustomColorInput, GamutMappingMode,
    GamutTarget, ResolveCustomColorsOptions, SystemColorToken, TonalPalette, TonalPaletteOptions,
    build_dynamic_scheme, build_dynamic_scheme_with_physics, create_palettes_from_source,
    create_theme, hex_to_okyct, okyct_to_hex, resolve_custom_colors,
    run_colorimetric_invariant_suite,
};

#[test]
fn colorimetric_invariant_suite_passes_all_five_checks() {
    let results = run_colorimetric_invariant_suite();
    assert_eq!(results.len(), 5);
    for item in &results {
        assert!(
            item.passed,
            "Invariant {} failed: {} (measured: {}, threshold: {})",
            item.id, item.name, item.measured_value, item.threshold
        );
    }
}

#[test]
fn tonal_palette_lru_cache_and_bounds_work() {
    let palette = TonalPalette::from_hex(
        "#2563eb",
        TonalPaletteOptions {
            max_cache_size: 4,
            ..Default::default()
        },
    )
    .unwrap();
    let t40 = palette.tone(40.0).unwrap();
    let t40_again = palette.tone(40.0).unwrap();
    assert_eq!(t40, t40_again);
    assert!(palette.cache_size() <= 8);

    let p3_css = palette.tone_css(50.0, CssColorFormat::DisplayP3).unwrap();
    assert!(p3_css.starts_with("color(display-p3 "));

    let oklch_css = palette.tone_css(50.0, CssColorFormat::Oklch).unwrap();
    assert!(oklch_css.starts_with("oklch("));
}

#[test]
fn display_p3_rejects_okyct_to_hex() {
    let err = okyct_to_hex(
        hex_to_okyct("#2563eb").unwrap(),
        ColorConversionOptions::new(GamutTarget::DisplayP3, GamutMappingMode::PreserveTone),
    )
    .unwrap_err();
    assert!(err.message().contains("okyctToHex"));

    let invalid = okyct_to_hex(
        okyct::Okyct::new(f64::NAN, 0.2, 50.0),
        ColorConversionOptions::new(GamutTarget::DisplayP3, GamutMappingMode::PreserveTone),
    )
    .unwrap_err();
    assert!(invalid.message().contains("use okyctToDisplayP3Css"));
}

#[test]
fn create_theme_supports_simple_seed_and_audits() {
    let theme = create_theme(&CreateThemeOptions::new("#2563eb")).unwrap();
    for item in theme.audit_contrast(okyct::ThemeMode::Dark).unwrap() {
        assert!(
            item.wcag_pass_aa,
            "Dark contrast failed for {:?}",
            item.fg_role
        );
        assert!(item.apca_pass, "Dark APCA failed for {:?}", item.fg_role);
    }
    for item in theme.audit_contrast(okyct::ThemeMode::Light).unwrap() {
        assert!(
            item.wcag_pass_aa,
            "Light contrast failed for {:?}",
            item.fg_role
        );
        assert!(item.apca_pass, "Light APCA failed for {:?}", item.fg_role);
    }
}

#[test]
fn contrast_level_outside_range_throws_and_bright_surround_still_caps() {
    let mut high = CreateThemeOptions::new("#2563eb");
    high.contrast_level = 2.0;
    let theme_error = create_theme(&high).unwrap_err();
    assert_eq!(
        theme_error.message(),
        "Invalid contrastLevel: 2. Expected a finite number in [-1.0, 1.0]."
    );

    let mut low = CreateThemeOptions::new("#2563eb");
    low.contrast_level = -1.0;
    assert_eq!(create_theme(&low).unwrap().contrast_level, -1.0);

    let mut custom = ResolveCustomColorsOptions::default();
    custom.contrast_level = -2.0;
    let custom_error = resolve_custom_colors(
        &[CustomColorInput {
            id: None,
            name: "brand".to_string(),
            label: None,
            source_hex: "#10B981".to_string(),
            harmonize: Some(true),
        }],
        "#2563eb",
        &custom,
    )
    .unwrap_err();
    assert!(custom_error.message().contains("Invalid contrastLevel: -2"));

    let palettes =
        create_palettes_from_source("#2563eb", CreatePalettesOptions::default()).unwrap();
    let mut missing_port = BuildDynamicSchemeOptions::default();
    missing_port.contrast_level = 0.0;
    let port_error = build_dynamic_scheme_with_physics(&palettes, &missing_port, None).unwrap_err();
    assert_eq!(port_error.message(), "A display physics port is required.");

    let mut scheme = BuildSchemeOptions::default();
    scheme.ambient = AmbientSurround::Bright;
    scheme.contrast_level = 0.8;
    let boosted = build_dynamic_scheme("#2563eb", &scheme).unwrap();
    scheme.contrast_level = 1.0;
    let capped = build_dynamic_scheme("#2563eb", &scheme).unwrap();
    assert_eq!(
        boosted.get(SystemColorToken::Primary),
        capped.get(SystemColorToken::Primary)
    );
}
