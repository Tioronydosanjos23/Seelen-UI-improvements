use seelen_core::resource::WidgetId;
use serde::{Deserialize, Serialize};
use tauri::{path::BaseDirectory, Manager};

use crate::{app::get_app_handle, error::Result, utils::constants::SEELEN_COMMON};

const STATE_FILE: &str = "migration_state.json";

#[derive(Debug, Default, Serialize, Deserialize)]
struct MigrationState {
    last_applied: u32,
}

impl MigrationState {
    fn load() -> Self {
        let path = SEELEN_COMMON.app_data_dir().join(STATE_FILE);
        std::fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default()
    }

    fn save(&self) -> Result<()> {
        let path = SEELEN_COMMON.app_data_dir().join(STATE_FILE);
        let json = serde_json::to_string_pretty(self)?;
        std::fs::write(path, json)?;
        Ok(())
    }
}

struct Migration {
    version: u32,
    name: &'static str,
    run: fn() -> Result<()>,
}

fn migration_v1_8_3() -> Result<()> {
    let path = get_app_handle().path();
    let data_path = path.app_data_dir()?;

    let old_path = path.resolve(".config/seelen", BaseDirectory::Home)?;
    if old_path.exists() {
        log::trace!("Migrating user settings from {old_path:?}");
        for entry in std::fs::read_dir(&old_path)?.flatten() {
            if entry.file_type()?.is_dir() {
                continue;
            }
            std::fs::copy(entry.path(), data_path.join(entry.file_name()))?;
        }
        std::fs::remove_dir_all(&old_path)?;
    }
    Ok(())
}

fn migration_v2_1_0() -> Result<()> {
    let old_folder = SEELEN_COMMON.app_data_dir().join("placeholders");
    let old = old_folder.join("custom.yml");
    if old.exists() {
        std::fs::copy(old, SEELEN_COMMON.app_cache_dir().join("toolbar_items.yml"))?;
        std::fs::remove_dir_all(old_folder)?;
    }
    Ok(())
}

fn migration_v2_3_9() -> Result<()> {
    let handle = get_app_handle();
    let data_path = handle.path().app_data_dir()?;

    let old_soundpacks = data_path.join("sounds");
    if old_soundpacks.exists() {
        std::fs::remove_dir_all(old_soundpacks)?;
    }

    let old_iconpacks = data_path.join("icons");
    if old_iconpacks.exists() {
        std::fs::remove_dir_all(old_iconpacks)?;
    }
    Ok(())
}

fn migration_v2_4_10() -> Result<()> {
    let old_path = SEELEN_COMMON.user_icons_path().join("system");
    if old_path.exists() {
        std::fs::remove_dir_all(old_path)?;
    }
    Ok(())
}

fn migration_v2_5_0() -> Result<()> {
    let old = SEELEN_COMMON.app_data_dir().join("applications.yml");
    if old.exists() {
        std::fs::rename(
            old,
            SEELEN_COMMON.app_data_dir().join("settings_by_app.yml"),
        )?;
    }

    let old_weg_save = SEELEN_COMMON.app_data_dir().join("seelenweg_items_v2.yml");
    if old_weg_save.exists() {
        let new_weg_save = SEELEN_COMMON
            .widget_data_dir(&WidgetId::known_weg())
            .join("state.yml");
        std::fs::create_dir_all(new_weg_save.parent().unwrap())?;
        std::fs::rename(old_weg_save, new_weg_save)?;
    }

    let old_toolbar_save = SEELEN_COMMON.app_data_dir().join("toolbar_items.yml");
    if old_toolbar_save.exists() {
        let new_toolbar_save = SEELEN_COMMON
            .widget_data_dir(&WidgetId::known_toolbar())
            .join("state.yml");
        std::fs::create_dir_all(new_toolbar_save.parent().unwrap())?;
        std::fs::rename(old_toolbar_save, new_toolbar_save)?;
    }
    Ok(())
}

pub struct Migrations;

impl Migrations {
    pub fn run() -> Result<()> {
        let migrations = [
            Migration { version: 1, name: "v1_8_3", run: migration_v1_8_3 },
            Migration { version: 2, name: "v2_1_0", run: migration_v2_1_0 },
            Migration { version: 3, name: "v2_3_9", run: migration_v2_3_9 },
            Migration { version: 4, name: "v2_4_10", run: migration_v2_4_10 },
            Migration { version: 5, name: "v2_5_0", run: migration_v2_5_0 },
        ];

        let state = MigrationState::load();
        let mut max_applied = state.last_applied;

        for m in migrations.iter().filter(|m| m.version > state.last_applied) {
            log::trace!("Running migration {} (v{})", m.name, m.version);
            (m.run)()?;
            max_applied = m.version;
        }

        if max_applied > state.last_applied {
            MigrationState { last_applied: max_applied }.save()?;
        }

        Ok(())
    }
}
