use crate::types::{Collection, CollectionItem, CollectionSummary};
use std::path::{Path, PathBuf};
use uuid::Uuid;

fn collections_dir(workspace: &Path) -> PathBuf {
    workspace.join("collections")
}

fn collection_path(workspace: &Path, id: Uuid) -> PathBuf {
    collections_dir(workspace).join(format!("{}.collection.json", id))
}

fn count_requests(items: &[CollectionItem]) -> usize {
    items
        .iter()
        .map(|item| match item {
            CollectionItem::Request(_) => 1,
            CollectionItem::Folder { items, .. } => count_requests(items),
        })
        .sum()
}

pub fn ensure_dir(workspace: &Path) -> anyhow::Result<()> {
    let dir = collections_dir(workspace);
    if !dir.exists() {
        std::fs::create_dir_all(&dir)?;
    }
    Ok(())
}

pub fn list(workspace: &Path) -> anyhow::Result<Vec<CollectionSummary>> {
    let dir = collections_dir(workspace);
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut summaries = Vec::new();
    for entry in std::fs::read_dir(&dir)? {
        let entry = entry?;
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) == Some("json") {
            let content = std::fs::read_to_string(&path)?;
            if let Ok(col) = serde_json::from_str::<Collection>(&content) {
                summaries.push(CollectionSummary {
                    id: col.id,
                    name: col.name,
                    description: col.description,
                    request_count: count_requests(&col.items),
                });
            }
        }
    }

    summaries.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(summaries)
}

pub fn load(workspace: &Path, id: Uuid) -> anyhow::Result<Collection> {
    let path = collection_path(workspace, id);
    let content = std::fs::read_to_string(&path)?;
    let collection = serde_json::from_str(&content)?;
    Ok(collection)
}

pub fn save(workspace: &Path, collection: &Collection) -> anyhow::Result<()> {
    ensure_dir(workspace)?;
    let path = collection_path(workspace, collection.id);
    let content = serde_json::to_string_pretty(collection)?;
    std::fs::write(&path, content)?;
    Ok(())
}

pub fn delete(workspace: &Path, id: Uuid) -> anyhow::Result<()> {
    let path = collection_path(workspace, id);
    if path.exists() {
        std::fs::remove_file(&path)?;
    }
    Ok(())
}

pub fn create(workspace: &Path, name: String) -> anyhow::Result<Collection> {
    let collection = Collection {
        id: Uuid::new_v4(),
        name,
        description: None,
        variables: Vec::new(),
        items: Vec::new(),
    };
    save(workspace, &collection)?;
    Ok(collection)
}

/// Find and return a mutable reference to the items vec at the given folder path.
fn find_items_mut<'a>(
    items: &'a mut Vec<CollectionItem>,
    folder_path: &[Uuid],
) -> Option<&'a mut Vec<CollectionItem>> {
    if folder_path.is_empty() {
        return Some(items);
    }

    let target_id = folder_path[0];
    for item in items.iter_mut() {
        if let CollectionItem::Folder { id, items, .. } = item {
            if *id == target_id {
                return find_items_mut(items, &folder_path[1..]);
            }
        }
    }
    None
}

pub fn add_request(
    workspace: &Path,
    collection_id: Uuid,
    folder_path: &[Uuid],
    request: crate::types::RequestSpec,
) -> anyhow::Result<()> {
    let mut collection = load(workspace, collection_id)?;
    let items = find_items_mut(&mut collection.items, folder_path)
        .ok_or_else(|| anyhow::anyhow!("Folder not found"))?;
    items.push(CollectionItem::Request(request));
    save(workspace, &collection)?;
    Ok(())
}

pub fn add_folder(
    workspace: &Path,
    collection_id: Uuid,
    parent_path: &[Uuid],
    name: String,
) -> anyhow::Result<Uuid> {
    let mut collection = load(workspace, collection_id)?;
    let items = find_items_mut(&mut collection.items, parent_path)
        .ok_or_else(|| anyhow::anyhow!("Parent folder not found"))?;
    let folder_id = Uuid::new_v4();
    items.push(CollectionItem::Folder {
        id: folder_id,
        name,
        description: None,
        items: Vec::new(),
    });
    save(workspace, &collection)?;
    Ok(folder_id)
}

/// Remove an item (request or folder) by ID from anywhere in the tree.
fn remove_item_recursive(items: &mut Vec<CollectionItem>, item_id: Uuid) -> bool {
    if let Some(pos) = items.iter().position(|item| match item {
        CollectionItem::Request(r) => r.id == item_id,
        CollectionItem::Folder { id, .. } => *id == item_id,
    }) {
        items.remove(pos);
        return true;
    }

    for item in items.iter_mut() {
        if let CollectionItem::Folder { items, .. } = item {
            if remove_item_recursive(items, item_id) {
                return true;
            }
        }
    }
    false
}

pub fn delete_item(
    workspace: &Path,
    collection_id: Uuid,
    item_id: Uuid,
) -> anyhow::Result<()> {
    let mut collection = load(workspace, collection_id)?;
    if !remove_item_recursive(&mut collection.items, item_id) {
        anyhow::bail!("Item not found");
    }
    save(workspace, &collection)?;
    Ok(())
}

/// Update a request in place by ID.
fn update_request_recursive(
    items: &mut [CollectionItem],
    request: &crate::types::RequestSpec,
) -> bool {
    for item in items.iter_mut() {
        match item {
            CollectionItem::Request(r) if r.id == request.id => {
                *r = request.clone();
                return true;
            }
            CollectionItem::Folder { items, .. } => {
                if update_request_recursive(items, request) {
                    return true;
                }
            }
            _ => {}
        }
    }
    false
}

pub fn update_request(
    workspace: &Path,
    collection_id: Uuid,
    request: &crate::types::RequestSpec,
) -> anyhow::Result<()> {
    let mut collection = load(workspace, collection_id)?;
    if !update_request_recursive(&mut collection.items, request) {
        anyhow::bail!("Request not found");
    }
    save(workspace, &collection)?;
    Ok(())
}
