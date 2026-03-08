use crate::state::AppState;
use columbi_core::types::{Collection, CollectionSummary, RequestSpec};
use tauri::State;
use uuid::Uuid;

fn get_workspace(state: &State<'_, AppState>) -> Result<std::path::PathBuf, String> {
    let ws = state.workspace_path.lock().map_err(|e| e.to_string())?;
    ws.clone().ok_or_else(|| "No workspace open".to_string())
}

#[tauri::command]
pub fn list_collections(state: State<'_, AppState>) -> Result<Vec<CollectionSummary>, String> {
    let path = get_workspace(&state)?;
    columbi_core::collection::list(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_collection(state: State<'_, AppState>, id: String) -> Result<Collection, String> {
    let path = get_workspace(&state)?;
    let uuid: Uuid = id.parse().map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::collection::load(&path, uuid).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_collection(state: State<'_, AppState>, name: String) -> Result<Collection, String> {
    let path = get_workspace(&state)?;
    columbi_core::collection::create(&path, name).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_collection(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let path = get_workspace(&state)?;
    let uuid: Uuid = id.parse().map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::collection::delete(&path, uuid).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn save_collection(state: State<'_, AppState>, collection: Collection) -> Result<(), String> {
    let path = get_workspace(&state)?;
    columbi_core::collection::save(&path, &collection).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_request_to_collection(
    state: State<'_, AppState>,
    collection_id: String,
    folder_path: Vec<String>,
    request: RequestSpec,
) -> Result<(), String> {
    let path = get_workspace(&state)?;
    let col_uuid: Uuid = collection_id
        .parse()
        .map_err(|e: uuid::Error| e.to_string())?;
    let folder_uuids: Vec<Uuid> = folder_path
        .iter()
        .map(|s| s.parse().map_err(|e: uuid::Error| e.to_string()))
        .collect::<Result<_, _>>()?;
    columbi_core::collection::add_request(&path, col_uuid, &folder_uuids, request)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_folder_to_collection(
    state: State<'_, AppState>,
    collection_id: String,
    parent_path: Vec<String>,
    name: String,
) -> Result<String, String> {
    let path = get_workspace(&state)?;
    let col_uuid: Uuid = collection_id
        .parse()
        .map_err(|e: uuid::Error| e.to_string())?;
    let parent_uuids: Vec<Uuid> = parent_path
        .iter()
        .map(|s| s.parse().map_err(|e: uuid::Error| e.to_string()))
        .collect::<Result<_, _>>()?;
    let folder_id =
        columbi_core::collection::add_folder(&path, col_uuid, &parent_uuids, name)
            .map_err(|e| e.to_string())?;
    Ok(folder_id.to_string())
}

#[tauri::command]
pub fn delete_collection_item(
    state: State<'_, AppState>,
    collection_id: String,
    item_id: String,
) -> Result<(), String> {
    let path = get_workspace(&state)?;
    let col_uuid: Uuid = collection_id
        .parse()
        .map_err(|e: uuid::Error| e.to_string())?;
    let item_uuid: Uuid = item_id.parse().map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::collection::delete_item(&path, col_uuid, item_uuid).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_collection_request(
    state: State<'_, AppState>,
    collection_id: String,
    request: RequestSpec,
) -> Result<(), String> {
    let path = get_workspace(&state)?;
    let col_uuid: Uuid = collection_id
        .parse()
        .map_err(|e: uuid::Error| e.to_string())?;
    columbi_core::collection::update_request(&path, col_uuid, &request).map_err(|e| e.to_string())
}
