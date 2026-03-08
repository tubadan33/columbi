use crate::types::Environment;
use std::path::{Path, PathBuf};
use uuid::Uuid;

fn environments_dir(workspace: &Path) -> PathBuf {
    workspace.join("environments")
}

fn environment_path(workspace: &Path, id: Uuid) -> PathBuf {
    environments_dir(workspace).join(format!("{}.environment.json", id))
}

pub fn ensure_dir(workspace: &Path) -> anyhow::Result<()> {
    let dir = environments_dir(workspace);
    if !dir.exists() {
        std::fs::create_dir_all(&dir)?;
    }
    Ok(())
}

pub fn list(workspace: &Path) -> anyhow::Result<Vec<Environment>> {
    let dir = environments_dir(workspace);
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut envs = Vec::new();
    for entry in std::fs::read_dir(&dir)? {
        let entry = entry?;
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) == Some("json") {
            let content = std::fs::read_to_string(&path)?;
            if let Ok(env) = serde_json::from_str::<Environment>(&content) {
                envs.push(env);
            }
        }
    }

    envs.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(envs)
}

pub fn load(workspace: &Path, id: Uuid) -> anyhow::Result<Environment> {
    let path = environment_path(workspace, id);
    let content = std::fs::read_to_string(&path)?;
    let env = serde_json::from_str(&content)?;
    Ok(env)
}

pub fn save(workspace: &Path, env: &Environment) -> anyhow::Result<()> {
    ensure_dir(workspace)?;
    let path = environment_path(workspace, env.id);
    let content = serde_json::to_string_pretty(env)?;
    std::fs::write(&path, content)?;
    Ok(())
}

pub fn delete(workspace: &Path, id: Uuid) -> anyhow::Result<()> {
    let path = environment_path(workspace, id);
    if path.exists() {
        std::fs::remove_file(&path)?;
    }
    Ok(())
}

pub fn create(workspace: &Path, name: String) -> anyhow::Result<Environment> {
    let env = Environment {
        id: Uuid::new_v4(),
        name,
        variables: Vec::new(),
    };
    save(workspace, &env)?;
    Ok(env)
}
