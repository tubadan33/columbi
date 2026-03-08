import { invoke } from "@tauri-apps/api/core";
import type {
  SendRequestPayload,
  ExecutionResult,
  CollectionSummary,
  Collection,
  Environment,
  WorkspaceConfig,
  RequestSpec,
} from "../types";

// Request
export async function sendRequest(
  payload: SendRequestPayload
): Promise<ExecutionResult> {
  return invoke("send_request", { payload });
}

// Workspace
export async function openWorkspace(path: string): Promise<WorkspaceConfig> {
  return invoke("open_workspace", { path });
}

export async function getWorkspaceConfig(): Promise<WorkspaceConfig | null> {
  return invoke("get_workspace_config");
}

export async function getWorkspacePath(): Promise<string | null> {
  return invoke("get_workspace_path");
}

export async function setActiveEnvironment(
  envId: string | null
): Promise<void> {
  return invoke("set_active_environment", { envId });
}

// Collections
export async function listCollections(): Promise<CollectionSummary[]> {
  return invoke("list_collections");
}

export async function getCollection(id: string): Promise<Collection> {
  return invoke("get_collection", { id });
}

export async function createCollection(name: string): Promise<Collection> {
  return invoke("create_collection", { name });
}

export async function deleteCollection(id: string): Promise<void> {
  return invoke("delete_collection", { id });
}

export async function saveCollection(collection: Collection): Promise<void> {
  return invoke("save_collection", { collection });
}

export async function addRequestToCollection(
  collectionId: string,
  folderPath: string[],
  request: RequestSpec
): Promise<void> {
  return invoke("add_request_to_collection", {
    collectionId,
    folderPath,
    request,
  });
}

export async function addFolderToCollection(
  collectionId: string,
  parentPath: string[],
  name: string
): Promise<string> {
  return invoke("add_folder_to_collection", {
    collectionId,
    parentPath,
    name,
  });
}

export async function deleteCollectionItem(
  collectionId: string,
  itemId: string
): Promise<void> {
  return invoke("delete_collection_item", { collectionId, itemId });
}

// Environments
export async function listEnvironments(): Promise<Environment[]> {
  return invoke("list_environments");
}

export async function getEnvironment(id: string): Promise<Environment> {
  return invoke("get_environment", { id });
}

export async function createEnvironment(name: string): Promise<Environment> {
  return invoke("create_environment", { name });
}

export async function saveEnvironment(env: Environment): Promise<void> {
  return invoke("save_environment", { env });
}

export async function deleteEnvironment(id: string): Promise<void> {
  return invoke("delete_environment", { id });
}
