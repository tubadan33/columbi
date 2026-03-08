use std::path::PathBuf;
use std::sync::Mutex;

pub struct AppState {
    pub client: Mutex<columbi_core::ApiClient>,
    pub workspace_path: Mutex<Option<PathBuf>>,
}
