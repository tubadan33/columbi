use regex::Regex;
use std::sync::LazyLock;

use crate::types::{
    AuthConfig, KeyValuePair, ResolvedBody, ResolvedRequest, RequestBody, RequestSpec,
    VariableScope,
};

static VAR_PATTERN: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\{\{(\w+)\}\}").unwrap());

impl VariableScope {
    /// Resolve a `{{variable}}` reference.
    /// Priority: collection > environment > global.
    pub fn get(&self, key: &str) -> Option<&String> {
        self.collection
            .get(key)
            .or_else(|| self.environment.get(key))
            .or_else(|| self.global.get(key))
    }

    /// Replace all `{{variable}}` placeholders in a string.
    pub fn interpolate(&self, input: &str) -> String {
        VAR_PATTERN
            .replace_all(input, |caps: &regex::Captures| {
                let key = &caps[1];
                self.get(key).cloned().unwrap_or_else(|| caps[0].to_string())
            })
            .into_owned()
    }

    /// Build a fully resolved request from a spec.
    pub fn resolve_request(&self, spec: &RequestSpec) -> ResolvedRequest {
        let url = self.build_url(spec);

        let mut headers: Vec<(String, String)> = spec
            .headers
            .iter()
            .filter(|h| h.enabled)
            .map(|h| (self.interpolate(&h.key), self.interpolate(&h.value)))
            .collect();

        self.apply_auth(&spec.auth, &mut headers);

        let body = self.resolve_body(&spec.body);

        ResolvedRequest {
            method: spec.method.clone(),
            url,
            headers,
            body,
        }
    }

    fn build_url(&self, spec: &RequestSpec) -> String {
        let base_url = self.interpolate(&spec.url);
        let enabled_params: Vec<&KeyValuePair> =
            spec.params.iter().filter(|p| p.enabled).collect();

        if enabled_params.is_empty() {
            return base_url;
        }

        let query: Vec<String> = enabled_params
            .iter()
            .map(|p| {
                format!(
                    "{}={}",
                    urlencoding(&self.interpolate(&p.key)),
                    urlencoding(&self.interpolate(&p.value))
                )
            })
            .collect();

        let separator = if base_url.contains('?') { "&" } else { "?" };
        format!("{}{}{}", base_url, separator, query.join("&"))
    }

    fn apply_auth(&self, auth: &AuthConfig, headers: &mut Vec<(String, String)>) {
        match auth {
            AuthConfig::None => {}
            AuthConfig::Bearer { token } => {
                let resolved = self.interpolate(token);
                headers.push(("Authorization".to_string(), format!("Bearer {}", resolved)));
            }
            AuthConfig::Basic { username, password } => {
                let user = self.interpolate(username);
                let pass = self.interpolate(password);
                let encoded = base64::Engine::encode(
                    &base64::engine::general_purpose::STANDARD,
                    format!("{}:{}", user, pass),
                );
                headers.push(("Authorization".to_string(), format!("Basic {}", encoded)));
            }
            AuthConfig::ApiKey { key, value, add_to } => {
                use crate::types::ApiKeyLocation;
                match add_to {
                    ApiKeyLocation::Header => {
                        headers.push((
                            self.interpolate(key),
                            self.interpolate(value),
                        ));
                    }
                    ApiKeyLocation::QueryParam => {
                        // Query param auth is handled at URL build time — for now we
                        // add it as a header and note this as a TODO for Phase 2.
                        headers.push((self.interpolate(key), self.interpolate(value)));
                    }
                }
            }
        }
    }

    fn resolve_body(&self, body: &RequestBody) -> ResolvedBody {
        match body {
            RequestBody::None => ResolvedBody::None,
            RequestBody::Json { data } => ResolvedBody::Text {
                data: self.interpolate(data),
                content_type: "application/json".to_string(),
            },
            RequestBody::Raw { data, content_type } => ResolvedBody::Text {
                data: self.interpolate(data),
                content_type: self.interpolate(content_type),
            },
            RequestBody::UrlEncoded { fields } => ResolvedBody::UrlEncoded {
                fields: fields
                    .iter()
                    .filter(|f| f.enabled)
                    .map(|f| (self.interpolate(&f.key), self.interpolate(&f.value)))
                    .collect(),
            },
            RequestBody::FormData { fields } => ResolvedBody::FormData {
                fields: fields
                    .iter()
                    .filter(|f| f.enabled)
                    .map(|f| (self.interpolate(&f.key), f.value.clone()))
                    .collect(),
            },
            RequestBody::Binary { file_path: _ } => {
                // Binary bodies are loaded at send time by the HTTP client.
                ResolvedBody::Binary {
                    data: Vec::new(), // placeholder — http_client reads the file
                }
            }
            RequestBody::Graphql { query, variables } => {
                let obj = serde_json::json!({
                    "query": self.interpolate(query),
                    "variables": variables.as_ref().map(|v| self.interpolate(v)),
                });
                ResolvedBody::Text {
                    data: obj.to_string(),
                    content_type: "application/json".to_string(),
                }
            }
        }
    }
}

/// Minimal URL encoding for query parameter components.
fn urlencoding(input: &str) -> String {
    let mut result = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            'A'..='Z' | 'a'..='z' | '0'..='9' | '-' | '_' | '.' | '~' => result.push(ch),
            _ => {
                for byte in ch.to_string().as_bytes() {
                    result.push_str(&format!("%{:02X}", byte));
                }
            }
        }
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    #[test]
    fn test_interpolate_simple() {
        let scope = VariableScope {
            global: HashMap::from([("host".to_string(), "example.com".to_string())]),
            ..Default::default()
        };
        assert_eq!(
            scope.interpolate("https://{{host}}/api"),
            "https://example.com/api"
        );
    }

    #[test]
    fn test_interpolate_priority() {
        let scope = VariableScope {
            global: HashMap::from([("url".to_string(), "global.com".to_string())]),
            environment: HashMap::from([("url".to_string(), "env.com".to_string())]),
            collection: HashMap::from([("url".to_string(), "col.com".to_string())]),
        };
        assert_eq!(scope.interpolate("{{url}}"), "col.com");
    }

    #[test]
    fn test_unresolved_kept() {
        let scope = VariableScope::default();
        assert_eq!(scope.interpolate("{{missing}}"), "{{missing}}");
    }
}
