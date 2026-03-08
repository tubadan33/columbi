pub mod collection;
pub mod environment;
pub mod http_client;
pub mod types;
pub mod variables;
pub mod workspace;

use http_client::{HttpClient, HttpError};
use types::{ExecutionResult, RequestSpec, VariableScope};

#[derive(Clone)]
pub struct ApiClient {
    pub http: HttpClient,
}

impl ApiClient {
    pub fn new() -> Self {
        Self {
            http: HttpClient::new(),
        }
    }

    /// Execute a request through the full pipeline:
    /// variable resolution → HTTP call → result.
    pub async fn execute_request(
        &self,
        spec: &RequestSpec,
        variables: &VariableScope,
    ) -> Result<ExecutionResult, HttpError> {
        let resolved = variables.resolve_request(spec);
        let resolved_url = resolved.url.clone();
        let response = self.http.execute(&resolved).await?;

        Ok(ExecutionResult {
            response,
            resolved_url,
        })
    }
}
