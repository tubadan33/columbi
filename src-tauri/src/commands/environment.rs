use crate::state::AppState;
use columbi_core::types::Environment;
use tauri::State;
use uuid::Uuid;

fn get_workspace(state: &State<'_, AppState>) -> Result<std::path::PathBuf, String> {
    let ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    ws.clone().ok_or_else(|| "No workspace open".to_string())
}

#[tauri::command]
pub fn list_environments(state: State<'_, AppState>) -> Result<Vec<Environment>, String> {
    let path = get_workspace(&state)?;
    columbi_core::environment::list(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_environment(state: State<'_, AppState>, id: String) -> Result<Environment, String> {
    let path = get_workspace(&state)?;
    let uuid: Uuid = id.parse().map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::environment::load(&path, uuid).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_environment(state: State<'_, AppState>, name: String) -> Result<Environment, String> {
    let path = get_workspace(&state)?;
    columbi_core::environment::create(&path, name).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn save_environment(state: State<'_, AppState>, env: Environment) -> Result<(), String> {
    let path = get_workspace(&state)?;
    columbi_core::environment::save(&path, &env).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_environment(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let path = get_workspace(&state)?;
    let uuid: Uuid = id.parse().map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::environment::delete(&path, uuid).map_err(|e| e.to_string())
}
