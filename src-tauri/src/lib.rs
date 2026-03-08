mod commands;
mod state;

use state::AppState;
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            client: Mutex::new(columbi_core::ApiClient::new()),
            workspace_path: Mutex::new(None),
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            // Request
            commands::request::send_request,
            // Workspace
            commands::workspace::open_workspace,
            commands::workspace::get_workspace_config,
            commands::workspace::get_workspace_path,
            commands::workspace::set_active_environment,
            // Collections
            commands::collection::list_collections,
            commands::collection::get_collection,
            commands::collection::create_collection,
            commands::collection::delete_collection,
            commands::collection::save_collection,
            commands::collection::add_request_to_collection,
            commands::collection::add_folder_to_collection,
            commands::collection::delete_collection_item,
            commands::collection::update_collection_request,
            // Environments
            commands::environment::list_environments,
            commands::environment::get_environment,
            commands::environment::create_environment,
            commands::environment::save_environment,
            commands::environment::delete_environment,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
