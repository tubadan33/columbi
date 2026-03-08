use crate::types::WorkspaceConfig;
use std::path::{Path, PathBuf};

fn config_path(workspace: &Path) -> PathBuf {
    workspace.join("workspace.json")
}

pub fn init(workspace: &Path, name: String) -> anyhow::Result<WorkspaceConfig> {
    std::fs::create_dir_all(workspace)?;
    crate::collection::ensure_dir(workspace)?;
    crate::environment::ensure_dir(workspace)?;

    let config = WorkspaceConfig {
        name,
        version: "1.0".to_string(),
        active_environment: None,
        global_variables: Vec::new(),
    };
    save(workspace, &config)?;
    Ok(config)
}

pub fn load(workspace: &Path) -> anyhow::Result<WorkspaceConfig> {
    let path = config_path(workspace);
    let content = std::fs::read_to_string(&path)?;
    let config = serde_json::from_str(&content)?;
    Ok(config)
}

pub fn save(workspace: &Path, config: &WorkspaceConfig) -> anyhow::Result<()> {
    let path = config_path(workspace);
    let content = serde_json::to_string_pretty(config)?;
    std::fs::write(&path, content)?;
    Ok(())
}

pub fn exists(workspace: &Path) -> bool {
    config_path(workspace).exists()
}
