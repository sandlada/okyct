use super::super::inbound::scheme_building::{
    DynamicSchemeColors, EmissivePanelType, SystemColorToken,
};
use crate::domain::models::OkyctError;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum SubpixelGeometry {
    RgbStripe,
    DiamondPentile,
    MicroOledHex,
    WrgbStripe,
}

impl SubpixelGeometry {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::RgbStripe => "rgb-stripe",
            Self::DiamondPentile => "diamond-pentile",
            Self::MicroOledHex => "micro-oled-hex",
            Self::WrgbStripe => "wrgb-stripe",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DarkSurfaceTones {
    pub lowest: f64,
    pub surface: f64,
    pub low: f64,
    pub container: f64,
    pub high: f64,
    pub highest: f64,
    pub bright: f64,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct EmissivePanelSpec {
    pub id: EmissivePanelType,
    pub name: &'static str,
    pub short_name: &'static str,
    pub badge: &'static str,
    pub subpixel_geometry: SubpixelGeometry,
    pub geometry_label: &'static str,
    pub description: &'static str,
    pub dark_surface_tones: DarkSurfaceTones,
    pub light_peak_tone_cap: f64,
    pub smear_rise_time_ms: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum EmitterState {
    Off,
    NearBlack,
    Active,
}

impl EmitterState {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Off => "off",
            Self::NearBlack => "near-black",
            Self::Active => "active",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ChannelPowerMw {
    pub r: f64,
    pub g: f64,
    pub b: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ColorEmissiveTelemetry {
    pub hex: String,
    pub r_linear: f64,
    pub g_linear: f64,
    pub b_linear: f64,
    pub power_mw: f64,
    pub channel_power_mw: ChannelPowerMw,
    pub apl_percent: f64,
    pub blue_stress_index: f64,
    pub is_pixel_off: bool,
    pub emitter_state: EmitterState,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EmissiveRoleKind {
    Surface,
    Foreground,
    Accent,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ContrastRolePair {
    pub fg_role: SystemColorToken,
    pub bg_role: SystemColorToken,
}

#[derive(Debug, Clone, PartialEq)]
pub struct SchemeEmissiveReport {
    pub profile: EmissivePanelType,
    pub spec: EmissivePanelSpec,
    pub estimated_total_power_mw: f64,
    pub power_savings_vs_lcd_pct: f64,
    pub channel_power_breakdown_mw: ChannelPowerMw,
    pub apl_percent: f64,
    pub abl_trigger_risk: &'static str,
    pub blue_subpixel_stress_index: f64,
    pub smear_rise_time_ms: f64,
    pub black_smear_risk: &'static str,
    pub pentile_fringing_risk: &'static str,
    pub pixel_off_ratio_pct: f64,
    pub min_wcag_contrast_after_opt: f64,
    pub min_wcag_contrast_pair: ContrastRolePair,
}

pub trait DisplayPhysicsPort {
    fn get_panel_spec(&self, profile: EmissivePanelType) -> EmissivePanelSpec;
    fn apply_blue_burn_in_guard(
        &self,
        hex: &str,
        max_blue_attenuation: f64,
        hue_shift_deg: f64,
    ) -> Result<String, OkyctError>;
    fn apply_subpixel_edge_compensation(
        &self,
        hex: &str,
        profile: EmissivePanelType,
        role_kind: EmissiveRoleKind,
    ) -> Result<String, OkyctError>;
    fn compute_color_emissive_telemetry(
        &self,
        hex: &str,
    ) -> Result<ColorEmissiveTelemetry, OkyctError>;
    fn analyze_emissive_scheme_metrics(
        &self,
        scheme: &DynamicSchemeColors,
        profile: EmissivePanelType,
    ) -> Result<SchemeEmissiveReport, OkyctError>;
}
