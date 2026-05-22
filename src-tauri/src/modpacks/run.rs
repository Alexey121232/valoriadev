use std::{collections::HashMap, io::Cursor, path::PathBuf, sync::Mutex};

use itertools::Itertools;
use serde::{Deserialize, Serialize};
use tauri::Manager;
use zip::ZipArchive;

use crate::{
    bundle::{extract::extract_bundle, get_bundle},
    metadata::ModpackMetadata,
    modpacks::install::install_game,
    state::{AppState, CurrentTask, GameState, TaskType},
};

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct RunModpackData {
    pub game_dir: String,
    pub modpack_id: String,

    pub bundle_url: String,
    pub bundle_crc32: String,

    pub jvm_args: Vec<String>,

    pub game_args: HashMap<String, String>,
    pub optional_files: HashMap<String, bool>,
}

async fn run_modpack_inner(
    data: RunModpackData,
    app: tauri::AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    let game_dir = PathBuf::from(data.game_dir.clone());

    state
        .lock()
        .unwrap()
        .set_game_state(app.clone(), GameState::Starting);

    // Download bundle (or get existing)
    let bundle = get_bundle(
        &game_dir,
        &data.modpack_id,
        &data.bundle_url,
        &data.bundle_crc32,
        |progress, max| {
            state.lock().unwrap().set_task(
                app.clone(),
                CurrentTask {
                    task_type: TaskType::DownloadBundle,
                    progress: progress as u32,
                    max: max as u32,
                },
            );
        },
    )
    .await?;

    // Read bundle metadata
    let mut zip = ZipArchive::new(Cursor::new(bundle))
        .map_err(|err| format!("Modpack bundle is not a valid ZIP: {:?}", err))?;

    let metadata_entry = zip
        .by_path("metadata.json")
        .map_err(|err| format!("Failed to read modpack bundle metadata: {:?}", err))?;

    let metadata: ModpackMetadata = serde_json::from_reader(metadata_entry)
        .map_err(|err| format!("Modpack bundle metadata is not valid: {:?}", err))?;

    // Install Minecraft
    let mc_dir = game_dir.join("instances").join(data.modpack_id);

    std::fs::create_dir_all(&mc_dir)
        .map_err(|err| format!("Failed to create the Minecraft directory: {:?}", err))?;

    let mut game = install_game(app.clone(), metadata.clone(), &game_dir, &mc_dir).await?;

    // Extract bundle
    let mut exclude_paths: Vec<String> = vec![];

    for optional_file in metadata.optional_files {
        let enabled = data
            .optional_files
            .get(&optional_file.path)
            .cloned()
            .unwrap_or(optional_file.default);

        if !enabled {
            exclude_paths.push(optional_file.path);
        }
    }

    extract_bundle(zip, &mc_dir, exclude_paths, |progress, max| {
        state.lock().unwrap().set_task(
            app.clone(),
            CurrentTask {
                task_type: TaskType::ExtractBundle,
                progress: progress as u32,
                max: max as u32,
            },
        );
    })
    .await
    .map_err(|err| format!("Failed to extract modpack bundle: {:?}", err))?;

    // Apply arguments
    for (key, value) in game.game_args.iter_mut().tuples() {
        let Some(new_value) = data.game_args.get(key) else {
            continue;
        };

        *value = new_value.to_string();
    }

    if let Some(auth_server) = metadata.auth_server {
        let injector_path = app
            .path()
            .resolve(
                "resources/authlib-injector-1.2.7.jar",
                tauri::path::BaseDirectory::Resource,
            )
            .map_err(|err| format!("Failed to resolve authlib-injector path: {:?}", err))?;

        game.jvm_args.push(format!(
            "-javaagent:{}={}",
            
            dunce::canonicalize(injector_path)
                .map_err(|err| format!("Unable to canonicalize path: {:?}", err))?
                .to_string_lossy(),

            auth_server
        ));
    }

    game.jvm_args.append(&mut data.jvm_args.clone());

    // Launch
    let mut child = game
        .spawn()
        .map_err(|err| format!("Failed to start Minecraft: {:?}", err))?;

    state.lock().unwrap().reset_task(app.clone());

    state
        .lock()
        .unwrap()
        .set_game_state(app.clone(), GameState::Running);

    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Mutex<AppState>>();

        let _ = child.wait();

        println!("Game stopped.");

        state
            .lock()
            .unwrap()
            .set_game_state(app.clone(), GameState::Stopped);
    });

    Ok(())
}

#[tauri::command]
pub async fn run_modpack(
    data: RunModpackData,
    app: tauri::AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    match run_modpack_inner(data, app.clone(), state.clone()).await {
        Ok(()) => Ok(()),
        Err(err) => {
            state.lock().unwrap().reset_task(app.clone());

            state
                .lock()
                .unwrap()
                .set_game_state(app, GameState::Stopped);

            Err(err)
        }
    }
}
