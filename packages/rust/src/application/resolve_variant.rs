use super::harmonize::{harmonize_hex, is_warm_hue};
use crate::domain::models::OkyctError;
use crate::domain::services::hex_to_okyct;
use crate::ports::inbound::{
    ChromaRule, HueRule, NeutralReferenceHue, PaletteRoleRule, PaletteVariant,
    ResolvedRoleCoordinate, ResolvedVariantCoordinates, StandardPaletteKey,
};
use std::collections::{BTreeMap, HashMap};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum VisitState {
    Visiting,
    Visited,
}

fn normalize_hue(degrees: f64) -> f64 {
    ((degrees % 360.0) + 360.0) % 360.0
}

fn apply_chroma_bounds(
    base: f64,
    min: Option<f64>,
    max: Option<f64>,
    preserve_achromatic: bool,
    seed_chroma: f64,
) -> f64 {
    if preserve_achromatic && seed_chroma == 0.0 {
        return 0.0;
    }
    let mut value = base;
    if let Some(min_val) = min {
        value = value.max(min_val);
    }
    if let Some(max_val) = max {
        value = value.min(max_val);
    }
    value.max(0.0)
}

fn role_dependencies(rule: &PaletteRoleRule) -> (Option<String>, Option<String>) {
    match rule {
        PaletteRoleRule::Hex { .. } => (None, None),
        PaletteRoleRule::Parametric { hue, chroma } => {
            let hue_dep = match hue {
                HueRule::RelativeTo { role, .. } => Some(role.clone()),
                _ => None,
            };
            let chroma_dep = match chroma {
                ChromaRule::RelativeTo { role, .. } => Some(role.clone()),
                _ => None,
            };
            (hue_dep, chroma_dep)
        }
    }
}

fn visit_role(
    role_name: &str,
    all_rules: &BTreeMap<String, PaletteRoleRule>,
    states: &mut HashMap<String, VisitState>,
    stack: &mut Vec<String>,
    order: &mut Vec<String>,
) -> Result<(), OkyctError> {
    if let Some(state) = states.get(role_name) {
        match state {
            VisitState::Visited => return Ok(()),
            VisitState::Visiting => {
                let start = stack.iter().position(|r| r == role_name).unwrap_or(0);
                let mut cycle: Vec<String> = stack[start..].to_vec();
                cycle.push(role_name.to_string());
                return Err(OkyctError::new(format!(
                    "Cyclic role dependency detected: {}",
                    cycle.join(" -> ")
                )));
            }
        }
    }

    let rule = all_rules.get(role_name).ok_or_else(|| {
        OkyctError::new(format!(
            "Referenced role '{role_name}' does not exist in variant"
        ))
    })?;

    states.insert(role_name.to_string(), VisitState::Visiting);
    stack.push(role_name.to_string());

    let (hue_dep, chroma_dep) = role_dependencies(rule);
    if let Some(dep) = hue_dep {
        if !all_rules.contains_key(&dep) {
            return Err(OkyctError::new(format!(
                "Role '{role_name}' hue.relativeTo references unknown role '{dep}'"
            )));
        }
        visit_role(&dep, all_rules, states, stack, order)?;
    }
    if let Some(dep) = chroma_dep {
        if !all_rules.contains_key(&dep) {
            return Err(OkyctError::new(format!(
                "Role '{role_name}' chroma.relativeTo references unknown role '{dep}'"
            )));
        }
        visit_role(&dep, all_rules, states, stack, order)?;
    }

    stack.pop();
    states.insert(role_name.to_string(), VisitState::Visited);
    order.push(role_name.to_string());
    Ok(())
}

pub fn resolve_palette_variant(
    source_hex: &str,
    variant: &PaletteVariant,
    harmonize_semantics: bool,
) -> Result<ResolvedVariantCoordinates, OkyctError> {
    let source = hex_to_okyct(source_hex)?;
    let seed_hue = source.h;
    let seed_chroma = source.c;

    let mut all_rules: BTreeMap<String, PaletteRoleRule> = BTreeMap::new();
    for key in StandardPaletteKey::ALL {
        let rule = variant.roles.get(&key).ok_or_else(|| {
            OkyctError::new(format!(
                "PaletteVariant '{}' is missing standard role '{}'",
                variant.id,
                key.as_str()
            ))
        })?;
        all_rules.insert(key.as_str().to_string(), rule.clone());
    }
    for (extra_name, rule) in &variant.extras {
        all_rules.insert(extra_name.clone(), rule.clone());
    }

    let mut states: HashMap<String, VisitState> = HashMap::new();
    let mut stack: Vec<String> = Vec::new();
    let mut order: Vec<String> = Vec::new();

    for role_name in all_rules.keys() {
        visit_role(role_name, &all_rules, &mut states, &mut stack, &mut order)?;
    }

    let mut resolved_map: BTreeMap<String, ResolvedRoleCoordinate> = BTreeMap::new();

    for role_name in order {
        let rule = all_rules
            .get(&role_name)
            .ok_or_else(|| OkyctError::new(format!("Missing role '{role_name}'")))?;
        let is_extra = variant.extras.contains_key(&role_name);

        let coord = match rule {
            PaletteRoleRule::Hex {
                hex,
                harmonize,
                harmonize_max_shift,
            } => {
                let effective_hex = if harmonize_semantics && *harmonize {
                    harmonize_hex(hex, source_hex, *harmonize_max_shift)?
                } else {
                    hex.clone()
                };
                let okyct = hex_to_okyct(&effective_hex)?;
                ResolvedRoleCoordinate {
                    role: role_name.clone(),
                    hue: normalize_hue(okyct.h),
                    chroma: okyct.c,
                    is_extra,
                    source_kind: "hex",
                    hue_dependency: None,
                    chroma_dependency: None,
                }
            }
            PaletteRoleRule::Parametric { hue, chroma } => {
                let (hue_val, hue_dep) = match hue {
                    HueRule::Offset { degrees } => (normalize_hue(seed_hue + degrees), None),
                    HueRule::Fixed { hue } => (normalize_hue(*hue), None),
                    HueRule::RelativeTo { role, degrees } => {
                        let target = resolved_map.get(role).ok_or_else(|| {
                            OkyctError::new(format!(
                                "Role '{role_name}' hue.relativeTo target '{role}' not yet resolved"
                            ))
                        })?;
                        (normalize_hue(target.hue + degrees), Some(role.clone()))
                    }
                };

                let (chroma_val, chroma_dep) = match chroma {
                    ChromaRule::Scale {
                        factor,
                        min,
                        max,
                        preserve_achromatic,
                    } => (
                        apply_chroma_bounds(
                            seed_chroma * factor,
                            *min,
                            *max,
                            *preserve_achromatic,
                            seed_chroma,
                        ),
                        None,
                    ),
                    ChromaRule::Fixed { chroma } => ((*chroma).max(0.0), None),
                    ChromaRule::Neutral {
                        scale,
                        warm_base,
                        cool_base,
                        reference_hue,
                    } => {
                        let ref_h = match reference_hue {
                            NeutralReferenceHue::Seed => seed_hue,
                            NeutralReferenceHue::SelfRole => hue_val,
                        };
                        let base = if is_warm_hue(ref_h)? {
                            *warm_base
                        } else {
                            *cool_base
                        };
                        ((base * scale).max(0.0), None)
                    }
                    ChromaRule::RelativeTo {
                        role,
                        factor,
                        min,
                        max,
                        preserve_achromatic,
                    } => {
                        let target = resolved_map.get(role).ok_or_else(|| {
                            OkyctError::new(format!(
                                "Role '{role_name}' chroma.relativeTo target '{role}' not yet resolved"
                            ))
                        })?;
                        (
                            apply_chroma_bounds(
                                target.chroma * factor,
                                *min,
                                *max,
                                *preserve_achromatic,
                                target.chroma,
                            ),
                            Some(role.clone()),
                        )
                    }
                };

                ResolvedRoleCoordinate {
                    role: role_name.clone(),
                    hue: hue_val,
                    chroma: chroma_val,
                    is_extra,
                    source_kind: "parametric",
                    hue_dependency: hue_dep,
                    chroma_dependency: chroma_dep,
                }
            }
        };

        resolved_map.insert(role_name, coord);
    }

    let mut roles = BTreeMap::new();
    for key in StandardPaletteKey::ALL {
        let coord = resolved_map.remove(key.as_str()).ok_or_else(|| {
            OkyctError::new(format!(
                "Resolved variant missing standard role '{}'",
                key.as_str()
            ))
        })?;
        roles.insert(key, coord);
    }

    Ok(ResolvedVariantCoordinates {
        source_hex: source_hex.to_string(),
        seed_hue,
        seed_chroma,
        roles,
        extras: resolved_map,
    })
}
