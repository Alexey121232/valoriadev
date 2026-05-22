use std::sync::Mutex;

pub mod bundle;
pub mod metadata;
pub mod modpacks;
pub mod server_status;
pub mod state;
pub mod system_info;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_single_instance::init(|_app, _args, _cwd| {}))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            modpacks::run::run_modpack,
            modpacks::list::list_instances,
            modpacks::metadata::get_modpack_metadata,
            state::get_state,
            system_info::get_system_info,
            server_status::get_server_status,
        ])
        .manage(Mutex::new(state::AppState::default()))
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
