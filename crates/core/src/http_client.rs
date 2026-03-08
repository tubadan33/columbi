use crate::types::{FormDataValue, KeyValuePair, ResolvedBody, ResolvedRequest, ResponseData};
use thiserror::Error;

#[derive(Error, Debug)]
pub enum HttpError {
    #[error("Request failed: {0}")]
    RequestFailed(#[from] reqwest::Error),
    #[error("Invalid URL: {0}")]
    InvalidUrl(String),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
}

#[derive(Clone)]
pub struct HttpClient {
    client: reqwest::Client,
}

impl HttpClient {
    pub fn new() -> Self {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(30))
            .build()
            .expect("Failed to create HTTP client");
        Self { client }
    }

    pub async fn execute(&self, request: &ResolvedRequest) -> Result<ResponseData, HttpError> {
        let method = match &request.method {
            crate::types::HttpMethod::Get => reqwest::Method::GET,
            crate::types::HttpMethod::Post => reqwest::Method::POST,
            crate::types::HttpMethod::Put => reqwest::Method::PUT,
            crate::types::HttpMethod::Patch => reqwest::Method::PATCH,
            crate::types::HttpMethod::Delete => reqwest::Method::DELETE,
            crate::types::HttpMethod::Options => reqwest::Method::OPTIONS,
            crate::types::HttpMethod::Head => reqwest::Method::HEAD,
        };

        let mut builder = self.client.request(method, &request.url);

        for (key, value) in &request.headers {
            builder = builder.header(key, value);
        }

        builder = match &request.body {
            ResolvedBody::None => builder,
            ResolvedBody::Text { data, content_type } => builder
                .header("Content-Type", content_type)
                .body(data.clone()),
            ResolvedBody::UrlEncoded { fields } => {
                builder.form(fields)
            }
            ResolvedBody::FormData { fields } => {
                let mut form = reqwest::multipart::Form::new();
                for (key, value) in fields {
                    match value {
                        FormDataValue::Text { value } => {
                            form = form.text(key.clone(), value.clone());
                        }
                        FormDataValue::File { path } => {
                            let bytes = tokio::fs::read(path).await?;
                            let filename = std::path::Path::new(path)
                                .file_name()
                                .map(|n| n.to_string_lossy().to_string())
                                .unwrap_or_default();
                            let part = reqwest::multipart::Part::bytes(bytes)
                                .file_name(filename);
                            form = form.part(key.clone(), part);
                        }
                    }
                }
                builder.multipart(form)
            }
            ResolvedBody::Binary { data } => {
                builder.body(data.clone())
            }
        };

        let start = std::time::Instant::now();
        let response = builder.send().await?;
        let elapsed = start.elapsed().as_millis() as u64;

        let status = response.status().as_u16();
        let status_text = response
            .status()
            .canonical_reason()
            .unwrap_or("Unknown")
            .to_string();

        let content_type = response
            .headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .map(|s| s.to_string());

        let headers: Vec<KeyValuePair> = response
            .headers()
            .iter()
            .map(|(k, v)| KeyValuePair {
                key: k.to_string(),
                value: v.to_str().unwrap_or("<binary>").to_string(),
                enabled: true,
                description: None,
            })
            .collect();

        let body = response.bytes().await?.to_vec();
        let size_bytes = body.len() as u64;
        let body_text = String::from_utf8(body.clone()).ok();

        Ok(ResponseData {
            status,
            status_text,
            headers,
            body,
            body_text,
            content_type,
            elapsed_ms: elapsed,
            size_bytes,
            timestamp: chrono::Utc::now(),
        })
    }
}
