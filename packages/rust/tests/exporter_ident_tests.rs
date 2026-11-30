use okyct::{
    CreateThemeOptions, CssSchemeMode, CustomColorInput, ExportCssVariablesOptions,
    ExportTailwindV4Options, ExportThemeOptions, ExportTokensBaseOptions, ResolvedCustomColor,
    TokenExportFormat, TonalPalette, create_theme, export_css_variables, export_tailwind_v4,
};

fn sample_custom(name: &str) -> ResolvedCustomColor {
    ResolvedCustomColor {
        id: name.to_string(),
        name: name.to_string(),
        label: name.to_string(),
        source_hex: "#ff0000".to_string(),
        harmonized_hex: "#ff0000".to_string(),
        hue_shift_deg: 0.0,
        color: "#ff0000".to_string(),
        on_color: "#000000".to_string(),
        color_container: "#ffcccc".to_string(),
        on_color_container: "#330000".to_string(),
        wcag_ratio_color: 5.0,
        wcag_ratio_container: 5.0,
        apca_lc_color: 60.0,
        apca_lc_container: 60.0,
        state_layers: None,
    }
}

fn css_options(
    color: ResolvedCustomColor,
    scheme_mode: CssSchemeMode,
) -> ExportCssVariablesOptions<TonalPalette> {
    ExportCssVariablesOptions {
        base: ExportTokensBaseOptions {
            custom_colors_light: vec![color.clone()],
            custom_colors_dark: vec![color],
            ..Default::default()
        },
        palettes: None,
        scheme_mode,
    }
}

#[test]
fn css_and_tailwind_exporters_reject_illegal_custom_color_names() {
    let theme = create_theme(&CreateThemeOptions::new("#2563eb")).unwrap();
    let names = [
        "foo; } body { background: red",
        "foo.bar",
        "/*x*/",
        "123",
        "---",
    ];
    for name in names {
        let color = sample_custom(name);
        for scheme_mode in [CssSchemeMode::LightDark, CssSchemeMode::Class] {
            let err = export_css_variables(
                &theme.schemes.light,
                &theme.schemes.dark,
                &css_options(color.clone(), scheme_mode),
            )
            .unwrap_err();
            assert!(err.message().contains(name), "{}", err.message());
        }
        let tailwind_err = export_tailwind_v4(
            &theme.schemes.light,
            &theme.schemes.dark,
            &ExportTailwindV4Options {
                base: ExportTokensBaseOptions {
                    custom_colors_light: vec![color.clone()],
                    custom_colors_dark: vec![color],
                    ..Default::default()
                },
                ..Default::default()
            },
        )
        .unwrap_err();
        assert!(
            tailwind_err.message().contains(name),
            "{}",
            tailwind_err.message()
        );
    }
}

#[test]
fn brand_blue_exports_and_tailwind_entry_is_opt_in() {
    let mut options = CreateThemeOptions::new("#2563eb");
    options.custom_colors.push(CustomColorInput {
        id: None,
        name: "brandBlue".to_string(),
        label: None,
        source_hex: "#1d4ed8".to_string(),
        harmonize: Some(false),
    });
    let theme = create_theme(&options).unwrap();
    let css = theme
        .export(&ExportThemeOptions {
            format: TokenExportFormat::Css,
            ..Default::default()
        })
        .unwrap();
    assert!(css.contains("--md-custom-color-brand-blue:"));

    let tailwind = theme
        .export(&ExportThemeOptions {
            format: TokenExportFormat::Tailwind,
            ..Default::default()
        })
        .unwrap();
    assert!(tailwind.contains("--color-brand-blue:"));
    assert!(!tailwind.contains("@import"));
    assert!(!tailwind.contains("@custom-variant"));
    assert!(tailwind.starts_with("/* Tailwind CSS v4 Theme Extension */\n@theme {"));

    let with_entry = theme
        .export(&ExportThemeOptions {
            format: TokenExportFormat::Tailwind,
            include_tailwind_entry: true,
            ..Default::default()
        })
        .unwrap();
    assert!(with_entry.contains("@import \"tailwindcss\";"));
    assert!(with_entry.contains("@custom-variant dark (&:where(.dark, .dark *));"));
    let import_at = with_entry.find("@import \"tailwindcss\";").unwrap();
    let variant_at = with_entry
        .find("@custom-variant dark (&:where(.dark, .dark *));")
        .unwrap();
    let theme_at = with_entry.find("@theme {").unwrap();
    assert!(import_at < variant_at && variant_at < theme_at);
}
