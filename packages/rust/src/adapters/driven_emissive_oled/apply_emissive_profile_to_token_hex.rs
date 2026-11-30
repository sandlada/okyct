use super::apply_blue_burn_in_guard::apply_blue_burn_in_guard;
use super::emissive_panel_specs::get_emissive_panel_spec;
use super::internal::apply_subpixel_edge_compensation::apply_subpixel_edge_compensation;
use crate::application::lookup_scheme_token_role::lookup_scheme_token_role_kind;
use crate::domain::models::{ColorConversionOptions, Okyct, OkyctError};
use crate::domain::services::{hex_to_okyct, okyct_to_hex, trim_ascii_whitespace};
use crate::ports::inbound::EmissivePanelType;
use crate::ports::outbound::EmissiveRoleKind;

fn is_valid_hex(trimmed: &str) -> bool {
    let bytes = trimmed.as_bytes();
    if bytes.first() != Some(&b'#') {
        return false;
    }
    let len = bytes.len() - 1;
    (len == 3 || len == 6) && bytes[1..].iter().all(|b| b.is_ascii_hexdigit())
}

pub fn apply_emissive_profile_to_token_hex(
    key: &str,
    hex: &str,
    profile: EmissivePanelType,
    burn_in_guard: bool,
    anti_fringing: bool,
) -> Result<String, OkyctError> {
    if !is_valid_hex(trim_ascii_whitespace(hex)) {
        return Ok(hex.to_string());
    }

    let lower_key = key.to_ascii_lowercase();
    let okyct = hex_to_okyct(hex)?;
    let spec = get_emissive_panel_spec(profile);

    let mut target_t = okyct.t;
    let mut target_c = okyct.c;

    if okyct.t <= 28.0 && (lower_key.contains("surface") || lower_key.contains("background")) {
        if lower_key.contains("lowest") {
            target_t = spec.dark_surface_tones.lowest;
        } else if lower_key.contains("low") {
            target_t = spec.dark_surface_tones.low;
        } else if lower_key.contains("highest") {
            target_t = spec.dark_surface_tones.highest;
        } else if lower_key.contains("high") {
            target_t = spec.dark_surface_tones.high;
        } else if lower_key.contains("bright") {
            target_t = spec.dark_surface_tones.bright;
        } else if lower_key.contains("container") {
            target_t = spec.dark_surface_tones.container;
        } else {
            target_t = spec.dark_surface_tones.surface;
        }
        if target_t == 0.0 {
            target_c = 0.0;
        }
    } else if okyct.t > spec.light_peak_tone_cap {
        target_t = spec.light_peak_tone_cap;
    }

    let mut out_hex = if target_t == 0.0 {
        "#000000".to_string()
    } else {
        okyct_to_hex(
            Okyct::new(okyct.h, target_c, target_t),
            ColorConversionOptions::default(),
        )?
    };

    if burn_in_guard {
        out_hex = apply_blue_burn_in_guard(&out_hex, 0.22, 3.0)?;
    }

    if anti_fringing {
        out_hex =
            apply_subpixel_edge_compensation(&out_hex, profile, classify_emissive_token_role(key))?;
    }

    Ok(out_hex)
}

fn classify_emissive_token_role(key: &str) -> EmissiveRoleKind {
    if let Some(kind) = lookup_scheme_token_role_kind(key) {
        return kind;
    }
    if is_on_prefix_foreground(key) {
        return EmissiveRoleKind::Foreground;
    }
    let lower_key = key.to_ascii_lowercase();
    if lower_key.contains("surface") || lower_key.contains("background") {
        return EmissiveRoleKind::Surface;
    }
    EmissiveRoleKind::Accent
}

fn is_on_prefix_foreground(key: &str) -> bool {
    let bytes = key.as_bytes();
    if bytes.len() >= 3 && bytes[0] == b'o' && bytes[1] == b'n' && bytes[2].is_ascii_uppercase() {
        return true;
    }
    let lower_key = key.to_ascii_lowercase();
    lower_key.starts_with("on-") || lower_key.starts_with("on_")
}

#[cfg(test)]
mod tests {
    use super::apply_emissive_profile_to_token_hex;
    use crate::ports::inbound::EmissivePanelType;

    fn apply(key: &str) -> String {
        apply_emissive_profile_to_token_hex(
            key,
            "#FF0000",
            EmissivePanelType::MicroOledXr,
            false,
            true,
        )
        .unwrap()
    }

    #[test]
    fn apply_emissive_profile_classifies_micro_oled_roles() {
        let accent = apply("primary");
        assert_eq!(accent, "#ee392b");
        for key in [
            "secondary",
            "primaryContainer",
            "primary-container",
            "brandBlue",
        ] {
            assert_eq!(apply(key), accent, "{key}");
        }
        for key in [
            "onPrimary",
            "surfaceContainer",
            "onBrand",
            "on-brand",
            "brandSurface",
            "outline",
            "outlineVariant",
            "outline-variant",
        ] {
            assert_eq!(apply(key), "#ff0000", "{key}");
        }
    }
}
