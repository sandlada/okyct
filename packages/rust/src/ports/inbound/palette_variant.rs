use crate::domain::models::OkyctError;
use crate::ports::inbound::StandardPaletteKey;
use std::collections::BTreeMap;

#[derive(Debug, Clone, PartialEq)]
pub enum HueRule {
    Offset { degrees: f64 },
    Fixed { hue: f64 },
    RelativeTo { role: String, degrees: f64 },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub enum NeutralReferenceHue {
    #[default]
    Seed,
    SelfRole,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ChromaRule {
    Scale {
        factor: f64,
        min: Option<f64>,
        max: Option<f64>,
        preserve_achromatic: bool,
    },
    Fixed {
        chroma: f64,
    },
    Neutral {
        scale: f64,
        warm_base: f64,
        cool_base: f64,
        reference_hue: NeutralReferenceHue,
    },
    RelativeTo {
        role: String,
        factor: f64,
        min: Option<f64>,
        max: Option<f64>,
        preserve_achromatic: bool,
    },
}

#[derive(Debug, Clone, PartialEq)]
pub enum PaletteRoleRule {
    Parametric {
        hue: HueRule,
        chroma: ChromaRule,
    },
    Hex {
        hex: String,
        harmonize: bool,
        harmonize_max_shift: f64,
    },
}

#[derive(Debug, Clone, PartialEq)]
pub enum PaletteRoleRulePatch {
    Replace(PaletteRoleRule),
    ParametricPatch {
        hue: Option<HueRule>,
        chroma: Option<ChromaRule>,
    },
}

#[derive(Debug, Clone, PartialEq)]
pub struct PaletteVariant {
    pub id: String,
    pub name: String,
    pub roles: BTreeMap<StandardPaletteKey, PaletteRoleRule>,
    pub extras: BTreeMap<String, PaletteRoleRule>,
}

impl Default for PaletteVariant {
    fn default() -> Self {
        Self::tonal_spot()
    }
}

fn default_semantic_roles() -> BTreeMap<StandardPaletteKey, PaletteRoleRule> {
    let mut roles = BTreeMap::new();
    roles.insert(
        StandardPaletteKey::Error,
        PaletteRoleRule::Hex {
            hex: "#BA1A1A".to_string(),
            harmonize: true,
            harmonize_max_shift: 15.0,
        },
    );
    roles.insert(
        StandardPaletteKey::Warning,
        PaletteRoleRule::Hex {
            hex: "#E69900".to_string(),
            harmonize: true,
            harmonize_max_shift: 18.0,
        },
    );
    roles.insert(
        StandardPaletteKey::Success,
        PaletteRoleRule::Hex {
            hex: "#1E8E3E".to_string(),
            harmonize: true,
            harmonize_max_shift: 18.0,
        },
    );
    roles.insert(
        StandardPaletteKey::Info,
        PaletteRoleRule::Hex {
            hex: "#0288D1".to_string(),
            harmonize: true,
            harmonize_max_shift: 18.0,
        },
    );
    roles
}

fn parametric(hue: HueRule, chroma: ChromaRule) -> PaletteRoleRule {
    PaletteRoleRule::Parametric { hue, chroma }
}

fn hue_offset(degrees: f64) -> HueRule {
    HueRule::Offset { degrees }
}

fn chroma_scale(factor: f64, min: Option<f64>, max: Option<f64>) -> ChromaRule {
    ChromaRule::Scale {
        factor,
        min,
        max,
        preserve_achromatic: true,
    }
}

fn chroma_fixed(chroma: f64) -> ChromaRule {
    ChromaRule::Fixed { chroma }
}

fn chroma_neutral(scale: f64, warm_base: f64, cool_base: f64) -> ChromaRule {
    ChromaRule::Neutral {
        scale,
        warm_base,
        cool_base,
        reference_hue: NeutralReferenceHue::Seed,
    }
}

fn is_standard_role_name(name: &str) -> bool {
    StandardPaletteKey::ALL
        .iter()
        .any(|key| key.as_str() == name)
}

fn validate_hue_rule(hue: &HueRule, role_name: &str) -> Result<(), OkyctError> {
    match hue {
        HueRule::Offset { degrees } => {
            if !degrees.is_finite() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has non-finite hue offset"
                )));
            }
        }
        HueRule::Fixed { hue } => {
            if !hue.is_finite() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has non-finite fixed hue"
                )));
            }
        }
        HueRule::RelativeTo { role, degrees } => {
            if role.trim().is_empty() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has empty relativeTo hue target"
                )));
            }
            if !degrees.is_finite() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has non-finite relativeTo hue degrees"
                )));
            }
        }
    }
    Ok(())
}

fn validate_chroma_bounds(
    min: Option<f64>,
    max: Option<f64>,
    role_name: &str,
) -> Result<(), OkyctError> {
    if let Some(min_val) = min {
        if !min_val.is_finite() || min_val < 0.0 {
            return Err(OkyctError::new(format!(
                "Role '{role_name}' has invalid min chroma {min_val}"
            )));
        }
    }
    if let Some(max_val) = max {
        if !max_val.is_finite() || max_val < 0.0 {
            return Err(OkyctError::new(format!(
                "Role '{role_name}' has invalid max chroma {max_val}"
            )));
        }
    }
    if let (Some(min_val), Some(max_val)) = (min, max) {
        if min_val > max_val {
            return Err(OkyctError::new(format!(
                "Role '{role_name}' has min chroma ({min_val}) > max chroma ({max_val})"
            )));
        }
    }
    Ok(())
}

fn validate_chroma_rule(chroma: &ChromaRule, role_name: &str) -> Result<(), OkyctError> {
    match chroma {
        ChromaRule::Scale {
            factor, min, max, ..
        } => {
            if !factor.is_finite() || *factor < 0.0 {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has invalid chroma scale factor"
                )));
            }
            validate_chroma_bounds(*min, *max, role_name)?;
        }
        ChromaRule::Fixed { chroma } => {
            if !chroma.is_finite() || *chroma < 0.0 {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has invalid fixed chroma"
                )));
            }
        }
        ChromaRule::Neutral {
            scale,
            warm_base,
            cool_base,
            ..
        } => {
            if !scale.is_finite()
                || *scale < 0.0
                || !warm_base.is_finite()
                || *warm_base < 0.0
                || !cool_base.is_finite()
                || *cool_base < 0.0
            {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has invalid neutral chroma parameters"
                )));
            }
        }
        ChromaRule::RelativeTo {
            role,
            factor,
            min,
            max,
            ..
        } => {
            if role.trim().is_empty() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has empty relativeTo chroma target"
                )));
            }
            if !factor.is_finite() || *factor < 0.0 {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has invalid relativeTo chroma factor"
                )));
            }
            validate_chroma_bounds(*min, *max, role_name)?;
        }
    }
    Ok(())
}

fn validate_role_rule(rule: &PaletteRoleRule, role_name: &str) -> Result<(), OkyctError> {
    match rule {
        PaletteRoleRule::Parametric { hue, chroma } => {
            validate_hue_rule(hue, role_name)?;
            validate_chroma_rule(chroma, role_name)?;
        }
        PaletteRoleRule::Hex {
            hex,
            harmonize_max_shift,
            ..
        } => {
            if hex.trim().is_empty() {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has empty hex value"
                )));
            }
            if !harmonize_max_shift.is_finite() || *harmonize_max_shift < 0.0 {
                return Err(OkyctError::new(format!(
                    "Role '{role_name}' has invalid harmonize_max_shift"
                )));
            }
        }
    }
    Ok(())
}

fn validate_variant(variant: &PaletteVariant) -> Result<(), OkyctError> {
    if variant.id.trim().is_empty() {
        return Err(OkyctError::new("PaletteVariant id must not be empty"));
    }
    for key in StandardPaletteKey::ALL {
        let rule = variant.roles.get(&key).ok_or_else(|| {
            OkyctError::new(format!(
                "PaletteVariant '{}' is missing standard role '{}'",
                variant.id,
                key.as_str()
            ))
        })?;
        validate_role_rule(rule, key.as_str())?;
    }
    for (extra_name, rule) in &variant.extras {
        let trimmed = extra_name.trim();
        if trimmed.is_empty() || trimmed != extra_name {
            return Err(OkyctError::new(format!(
                "Extra role name '{extra_name}' must be non-empty and trimmed"
            )));
        }
        if is_standard_role_name(trimmed) {
            return Err(OkyctError::new(format!(
                "Extra role name '{extra_name}' conflicts with standard palette key"
            )));
        }
        validate_role_rule(rule, extra_name)?;
    }
    Ok(())
}

impl PaletteVariant {
    pub fn tonal_spot() -> Self {
        let mut roles = default_semantic_roles();
        roles.insert(
            StandardPaletteKey::Primary,
            parametric(hue_offset(0.0), chroma_scale(1.0, Some(0.09), Some(0.18))),
        );
        roles.insert(
            StandardPaletteKey::Secondary,
            parametric(hue_offset(15.0), chroma_scale(0.45, Some(0.04), None)),
        );
        roles.insert(
            StandardPaletteKey::Tertiary,
            parametric(hue_offset(60.0), chroma_scale(0.65, Some(0.06), None)),
        );
        roles.insert(
            StandardPaletteKey::Neutral,
            parametric(hue_offset(0.0), chroma_neutral(1.0, 0.012, 0.014)),
        );
        roles.insert(
            StandardPaletteKey::NeutralVariant,
            parametric(hue_offset(0.0), chroma_neutral(2.2, 0.012, 0.014)),
        );
        Self {
            id: "tonalSpot".to_string(),
            name: "Tonal Spot".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn vibrant() -> Self {
        let mut roles = default_semantic_roles();
        roles.insert(
            StandardPaletteKey::Primary,
            parametric(hue_offset(0.0), chroma_scale(1.0, Some(0.12), None)),
        );
        roles.insert(
            StandardPaletteKey::Secondary,
            parametric(hue_offset(25.0), chroma_scale(0.7, Some(0.08), None)),
        );
        roles.insert(
            StandardPaletteKey::Tertiary,
            parametric(hue_offset(60.0), chroma_scale(0.85, Some(0.1), None)),
        );
        roles.insert(
            StandardPaletteKey::Neutral,
            parametric(hue_offset(0.0), chroma_neutral(1.5, 0.012, 0.014)),
        );
        roles.insert(
            StandardPaletteKey::NeutralVariant,
            parametric(hue_offset(0.0), chroma_neutral(2.2 * 1.3, 0.012, 0.014)),
        );
        Self {
            id: "vibrant".to_string(),
            name: "Vibrant".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn expressive() -> Self {
        let mut roles = default_semantic_roles();
        roles.insert(
            StandardPaletteKey::Primary,
            parametric(hue_offset(0.0), chroma_scale(1.0, Some(0.1), None)),
        );
        roles.insert(
            StandardPaletteKey::Secondary,
            parametric(hue_offset(90.0), chroma_scale(0.65, Some(0.07), None)),
        );
        roles.insert(
            StandardPaletteKey::Tertiary,
            parametric(hue_offset(180.0), chroma_scale(0.8, Some(0.09), None)),
        );
        roles.insert(
            StandardPaletteKey::Neutral,
            parametric(hue_offset(15.0), chroma_neutral(1.4, 0.012, 0.014)),
        );
        roles.insert(
            StandardPaletteKey::NeutralVariant,
            parametric(hue_offset(15.0), chroma_neutral(2.2 * 1.3, 0.012, 0.014)),
        );
        Self {
            id: "expressive".to_string(),
            name: "Expressive".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn neutral() -> Self {
        let mut roles = default_semantic_roles();
        roles.insert(
            StandardPaletteKey::Primary,
            parametric(hue_offset(0.0), chroma_scale(0.6, None, Some(0.08))),
        );
        roles.insert(
            StandardPaletteKey::Secondary,
            parametric(hue_offset(0.0), chroma_scale(0.35, None, Some(0.04))),
        );
        roles.insert(
            StandardPaletteKey::Tertiary,
            parametric(hue_offset(40.0), chroma_scale(0.45, None, Some(0.05))),
        );
        roles.insert(
            StandardPaletteKey::Neutral,
            parametric(hue_offset(0.0), chroma_neutral(0.8, 0.012, 0.014)),
        );
        roles.insert(
            StandardPaletteKey::NeutralVariant,
            parametric(hue_offset(0.0), chroma_neutral(2.2 * 0.8, 0.012, 0.014)),
        );
        Self {
            id: "neutral".to_string(),
            name: "Neutral".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn monochrome() -> Self {
        let mut roles = default_semantic_roles();
        for key in [
            StandardPaletteKey::Primary,
            StandardPaletteKey::Secondary,
            StandardPaletteKey::Tertiary,
            StandardPaletteKey::Neutral,
            StandardPaletteKey::NeutralVariant,
        ] {
            roles.insert(key, parametric(hue_offset(0.0), chroma_fixed(0.0)));
        }
        Self {
            id: "monochrome".to_string(),
            name: "Monochrome".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn fidelity() -> Self {
        let mut roles = default_semantic_roles();
        roles.insert(
            StandardPaletteKey::Primary,
            parametric(hue_offset(0.0), chroma_scale(1.0, None, None)),
        );
        roles.insert(
            StandardPaletteKey::Secondary,
            parametric(hue_offset(15.0), chroma_scale(0.5, None, None)),
        );
        roles.insert(
            StandardPaletteKey::Tertiary,
            parametric(hue_offset(30.0), chroma_scale(0.7, None, None)),
        );
        roles.insert(
            StandardPaletteKey::Neutral,
            parametric(hue_offset(0.0), chroma_neutral(1.0, 0.012, 0.014)),
        );
        roles.insert(
            StandardPaletteKey::NeutralVariant,
            parametric(hue_offset(0.0), chroma_neutral(2.2, 0.012, 0.014)),
        );
        Self {
            id: "fidelity".to_string(),
            name: "Fidelity".to_string(),
            roles,
            extras: BTreeMap::new(),
        }
    }

    pub fn built_in_all() -> Vec<Self> {
        vec![
            Self::tonal_spot(),
            Self::vibrant(),
            Self::expressive(),
            Self::neutral(),
            Self::monochrome(),
            Self::fidelity(),
        ]
    }

    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "tonalSpot" => Some(Self::tonal_spot()),
            "vibrant" => Some(Self::vibrant()),
            "expressive" => Some(Self::expressive()),
            "neutral" => Some(Self::neutral()),
            "monochrome" => Some(Self::monochrome()),
            "fidelity" => Some(Self::fidelity()),
            _ => None,
        }
    }

    pub fn define(
        id: impl Into<String>,
        name: Option<String>,
        base: Option<Self>,
        roles: BTreeMap<StandardPaletteKey, PaletteRoleRule>,
        extras: BTreeMap<String, PaletteRoleRule>,
    ) -> Result<Self, OkyctError> {
        let id = id.into();
        let base_variant = base.unwrap_or_else(Self::tonal_spot);
        let mut merged_roles = base_variant.roles;
        for (key, rule) in roles {
            merged_roles.insert(key, rule);
        }
        let mut merged_extras = base_variant.extras;
        for (key, rule) in extras {
            merged_extras.insert(key, rule);
        }
        let variant = Self {
            id: id.clone(),
            name: name.unwrap_or(id),
            roles: merged_roles,
            extras: merged_extras,
        };
        validate_variant(&variant)?;
        Ok(variant)
    }

    pub fn extend(
        &self,
        id: Option<String>,
        name: Option<String>,
        roles: BTreeMap<StandardPaletteKey, PaletteRoleRulePatch>,
        extras: BTreeMap<String, Option<PaletteRoleRulePatch>>,
    ) -> Result<Self, OkyctError> {
        let mut next_roles = self.roles.clone();
        for (key, patch) in roles {
            let existing = next_roles.get(&key).cloned();
            let updated = apply_role_patch(existing, patch, key.as_str())?;
            next_roles.insert(key, updated);
        }

        let mut next_extras = self.extras.clone();
        for (key, patch_opt) in extras {
            match patch_opt {
                None => {
                    next_extras.remove(&key);
                }
                Some(patch) => {
                    let existing = next_extras.get(&key).cloned();
                    let updated = apply_role_patch(existing, patch, &key)?;
                    next_extras.insert(key, updated);
                }
            }
        }

        let next_id = id.unwrap_or_else(|| self.id.clone());
        let next_name = name.unwrap_or_else(|| self.name.clone());
        let variant = Self {
            id: next_id,
            name: next_name,
            roles: next_roles,
            extras: next_extras,
        };
        validate_variant(&variant)?;
        Ok(variant)
    }
}

fn apply_role_patch(
    existing: Option<PaletteRoleRule>,
    patch: PaletteRoleRulePatch,
    role_name: &str,
) -> Result<PaletteRoleRule, OkyctError> {
    match patch {
        PaletteRoleRulePatch::Replace(rule) => Ok(rule),
        PaletteRoleRulePatch::ParametricPatch { hue, chroma } => match existing {
            Some(PaletteRoleRule::Parametric {
                hue: old_hue,
                chroma: old_chroma,
            }) => Ok(PaletteRoleRule::Parametric {
                hue: hue.unwrap_or(old_hue),
                chroma: chroma.unwrap_or(old_chroma),
            }),
            _ => Err(OkyctError::new(format!(
                "Cannot apply partial parametric patch to non-parametric or missing role '{role_name}'"
            ))),
        },
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct ResolvedRoleCoordinate {
    pub role: String,
    pub hue: f64,
    pub chroma: f64,
    pub is_extra: bool,
    pub source_kind: &'static str,
    pub hue_dependency: Option<String>,
    pub chroma_dependency: Option<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ResolvedVariantCoordinates {
    pub source_hex: String,
    pub seed_hue: f64,
    pub seed_chroma: f64,
    pub roles: BTreeMap<StandardPaletteKey, ResolvedRoleCoordinate>,
    pub extras: BTreeMap<String, ResolvedRoleCoordinate>,
}
