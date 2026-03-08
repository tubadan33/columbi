use crate::state::AppState;
use columbi_core::types::{
    AuthConfig, ExecutionResult, HttpMethod, KeyValuePair, RequestBody, RequestSpec, VariableScope,
};
use serde::Deserialize;
use tauri::State;
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct SendRequestPayload {
    pub method: HttpMethod,
    pub url: String,
    #[serde(default)]
    pub headers: Vec<HeaderEntry>,
    #[serde(default)]
    pub body: Option<String>,
    #[serde(default)]
    pub body_type: Option<String>,
    #[serde(default)]
    pub auth: Option<AuthPayload>,
    #[serde(default)]
    pub form_fields: Option<Vec<FormFieldPayload>>,
}

#[derive(Debug, Deserialize)]
pub struct HeaderEntry {
    pub key: String,
    pub value: String,
    pub enabled: bool,
}

#[derive(Debug, Deserialize)]
pub struct AuthPayload {
    #[serde(rename = "type")]
    pub auth_type: String,
    pub bearer_token: Option<String>,
    pub basic_username: Option<String>,
    pub basic_password: Option<String>,
    pub api_key_key: Option<String>,
    pub api_key_value: Option<String>,
    pub api_key_add_to: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct FormFieldPayload {
    pub key: String,
    pub value: String,
    pub field_type: String,
}

fn build_auth(auth: &Option<AuthPayload>) -> AuthConfig {
    match auth {
        None => AuthConfig::None,
        Some(a) => match a.auth_type.as_str() {
            "bearer" => AuthConfig::Bearer {
                token: a.bearer_token.clone().unwrap_or_default(),
            },
            "basic" => AuthConfig::Basic {
                username: a.basic_username.clone().unwrap_or_default(),
                password: a.basic_password.clone().unwrap_or_default(),
            },
            "api_key" => AuthConfig::ApiKey {
                key: a.api_key_key.clone().unwrap_or_default(),
                value: a.api_key_value.clone().unwrap_or_default(),
                add_to: match a.api_key_add_to.as_deref() {
                    Some("query_param") => columbi_core::types::ApiKeyLocation::QueryParam,
                    _ => columbi_core::types::ApiKeyLocation::Header,
                },
            },
            _ => AuthConfig::None,
        },
    }
}

fn build_body(
    body_type: Option<&str>,
    body: Option<String>,
    form_fields: Option<Vec<FormFieldPayload>>,
) -> RequestBody {
    match body_type {
        Some("json") => RequestBody::Json {
            data: body.unwrap_or_default(),
        },
        Some("raw") => RequestBody::Raw {
            data: body.unwrap_or_default(),
            content_type: "text/plain".to_string(),
        },
        Some("graphql") => {
            let raw = body.unwrap_or_default();
            // Body comes as JSON with "query" and "variables" fields
            match serde_json::from_str::<serde_json::Value>(&raw) {
                Ok(val) => RequestBody::Graphql {
                    query: val
                        .get("query")
                        .and_then(|v| v.as_str())
                        .unwrap_or_default()
                        .to_string(),
                    variables: val
                        .get("variables")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                },
                Err(_) => RequestBody::Graphql {
                    query: raw,
                    variables: None,
                },
            }
        }
        Some("form_data") => {
            let fields = form_fields
                .unwrap_or_default()
                .into_iter()
                .map(|f| columbi_core::types::FormDataField {
                    key: f.key,
                    value: match f.field_type.as_str() {
                        "file" => columbi_core::types::FormDataValue::File { path: f.value },
                        _ => columbi_core::types::FormDataValue::Text { value: f.value },
                    },
                    enabled: true,
                })
                .collect();
            RequestBody::FormData { fields }
        }
        Some("url_encoded") => {
            let fields = form_fields
                .unwrap_or_default()
                .into_iter()
                .map(|f| KeyValuePair {
                    key: f.key,
                    value: f.value,
                    enabled: true,
                    description: None,
                })
                .collect();
            RequestBody::UrlEncoded { fields }
        }
        _ => RequestBody::None,
    }
}

#[tauri::command]
pub async fn send_request(
    state: State<'_, AppState>,
    payload: SendRequestPayload,
) -> Result<ExecutionResult, String> {
    let headers = payload
        .headers
        .into_iter()
        .map(|h| KeyValuePair {
            key: h.key,
            value: h.value,
            enabled: h.enabled,
            description: None,
        })
        .collect();

    let auth = build_auth(&payload.auth);
    let body = build_body(
        payload.body_type.as_deref(),
        payload.body,
        payload.form_fields,
    );

    let spec = RequestSpec {
        id: Uuid::new_v4(),
        name: "Untitled Request".to_string(),
        method: payload.method,
        url: payload.url,
        params: Vec::new(),
        headers,
        body,
        auth,
        pre_request_script: None,
        post_response_script: None,
        description: None,
    };

    let variables = VariableScope::default();

    let http = {
        let client = state.client.lock().map_err(|e| e.to_string())?;
        client.http.clone()
    };

    let resolved = variables.resolve_request(&spec);
    let resolved_url = resolved.url.clone();
    let response = http.execute(&resolved).await.map_err(|e| e.to_string())?;

    Ok(ExecutionResult {
        response,
        resolved_url,
    })
}
