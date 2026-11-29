use crate::domain::services::trim_ascii_whitespace;
use crate::ports::inbound::SystemColorToken;
use crate::ports::outbound::EmissiveRoleKind;

use super::internal::scheme_token_role_map::{SchemeRoleKind, scheme_token_role};

pub(crate) fn lookup_scheme_token_role_kind(key: &str) -> Option<EmissiveRoleKind> {
    let token = SystemColorToken::parse(key).or_else(|| {
        let camel = to_camel_case_token_key(key);
        if camel == key {
            None
        } else {
            SystemColorToken::parse(&camel)
        }
    })?;
    Some(match scheme_token_role(token).kind {
        SchemeRoleKind::Surface => EmissiveRoleKind::Surface,
        SchemeRoleKind::Foreground => EmissiveRoleKind::Foreground,
        SchemeRoleKind::Accent => EmissiveRoleKind::Accent,
    })
}

fn to_camel_case_token_key(key: &str) -> String {
    let stripped = trim_ascii_whitespace(key).trim_start_matches('-');
    let chars: Vec<char> = stripped.chars().collect();
    let mut spaced = String::with_capacity(chars.len() + 8);
    for i in 0..chars.len() {
        let ch = chars[i];
        if i > 0 {
            let prev = chars[i - 1];
            let next = chars.get(i + 1).copied();
            let camel_boundary =
                (prev.is_ascii_lowercase() || prev.is_ascii_digit()) && ch.is_ascii_uppercase();
            let acronym_boundary = prev.is_ascii_uppercase()
                && ch.is_ascii_uppercase()
                && matches!(next, Some(next) if next.is_ascii_lowercase());
            if camel_boundary || acronym_boundary {
                spaced.push(' ');
            }
        }
        spaced.push(ch);
    }

    let mut parts = Vec::new();
    let mut current = String::new();
    for ch in spaced.chars() {
        if is_token_separator(ch) {
            if !current.is_empty() {
                parts.push(std::mem::take(&mut current));
            }
        } else {
            current.push(ch);
        }
    }
    if !current.is_empty() {
        parts.push(current);
    }

    let mut camel = String::new();
    for (index, part) in parts.iter().enumerate() {
        if index == 0 {
            camel.push_str(&part.to_ascii_lowercase());
            continue;
        }
        let mut letters = part.chars();
        if let Some(first) = letters.next() {
            camel.push(first.to_ascii_uppercase());
            camel.push_str(&letters.as_str().to_ascii_lowercase());
        }
    }
    camel
}

fn is_token_separator(ch: char) -> bool {
    matches!(ch, '-' | '_' | ' ' | '\t' | '\n' | '\r' | '\u{000c}')
}
