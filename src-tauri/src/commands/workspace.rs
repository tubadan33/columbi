use crate::state::AppState;
use columbi_core::types::WorkspaceConfig;
use tauri::State;

#[tauri::command]
pub fn open_workspace(state: State<'_, AppState>, path: String) -> Result<WorkspaceConfig, String> {
    let workspace_path = std::path::PathBuf::from(&path);

    // Initialize workspace if it doesn't exist
    let config = if columbi_core::workspace::exists(&workspace_path) {
        columbi_core::workspace::load(&workspace_path).map_err(|e| e.to_string())?
    } else {
        let name = workspace_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("My Workspace")
            .to_string();
        columbi_core::workspace::init(&workspace_path, name).map_err(|e| e.to_string())?
    };

    let mut ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    *ws = Some(workspace_path);

    Ok(config)
}

#[tauri::command]
pub fn get_workspace_config(state: State<'_, AppState>) -> Result<Option<WorkspaceConfig>, String> {
    let ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    match ws.as_ref() {
        Some(path) => {
            let config = columbi_core::workspace::load(path).map_err(|e| e.to_string())?;
            Ok(Some(config))
        }
        None => Ok(None),
    }
}

#[tauri::command]
pub fn get_workspace_path(state: State<'_, AppState>) -> Result<Option<String>, String> {
    let ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    Ok(ws.as_ref().map(|p| p.to_string_lossy().to_string()))
}

#[tauri::command]
pub fn set_active_environment(
    state: State<'_, AppState>,
    env_id: Option<String>,
) -> Result<(), String> {
    let ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    let path = ws.as_ref().ok_or("No workspace open")?;

    let mut config = columbi_core::workspace::load(path).map_err(|e| e.to_string())?;
    config.active_environment = env_id
        .as_deref()
        .map(|s| s.parse())
        .transpose()
        .map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::workspace::save(path, &config).map_err(|e| e.to_string())?;
    Ok(())
}
