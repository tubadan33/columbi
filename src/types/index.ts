export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "OPTIONS"
  | "HEAD";

export interface KeyValuePair {
  key: string;
  value: string;
  enabled: boolean;
  description?: string;
}

export type RequestBodyType =
  | "none"
  | "json"
  | "raw"
  | "form_data"
  | "url_encoded"
  | "binary"
  | "graphql";

export interface HeaderEntry {
  key: string;
  value: string;
  enabled: boolean;
}

export interface QueryParam {
  key: string;
  value: string;
  enabled: boolean;
}

export type AuthType = "none" | "bearer" | "basic" | "api_key";

export interface AuthConfig {
  type: AuthType;
  bearer_token?: string;
  basic_username?: string;
  basic_password?: string;
  api_key_key?: string;
  api_key_value?: string;
  api_key_add_to?: "header" | "query_param";
}

export interface FormDataField {
  key: string;
  value: string;
  enabled: boolean;
  type: "text" | "file";
}

export interface SendRequestPayload {
  method: HttpMethod;
  url: string;
  headers: HeaderEntry[];
  body?: string;
  body_type?: string;
  auth?: AuthPayload;
  form_fields?: FormDataFieldPayload[];
}

export interface AuthPayload {
  type: AuthType;
  bearer_token?: string;
  basic_username?: string;
  basic_password?: string;
  api_key_key?: string;
  api_key_value?: string;
  api_key_add_to?: string;
}

export interface FormDataFieldPayload {
  key: string;
  value: string;
  field_type: "text" | "file";
}

export interface ResponseData {
  status: number;
  status_text: string;
  headers: KeyValuePair[];
  body: number[];
  body_text?: string;
  content_type?: string;
  elapsed_ms: number;
  size_bytes: number;
  timestamp: string;
}

export interface ExecutionResult {
  response: ResponseData;
  resolved_url: string;
}

// Workspace & Collections
export interface WorkspaceConfig {
  name: string;
  version: string;
  active_environment?: string;
  global_variables: KeyValuePair[];
}

export interface CollectionSummary {
  id: string;
  name: string;
  description?: string;
  request_count: number;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  variables: KeyValuePair[];
  items: CollectionItem[];
}

export type CollectionItem =
  | { item_type: "request" } & RequestSpec
  | {
      item_type: "folder";
      id: string;
      name: string;
      description?: string;
      items: CollectionItem[];
    };

export interface RequestSpec {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValuePair[];
  headers: KeyValuePair[];
  body: RequestBody;
  auth: RequestAuth;
  pre_request_script?: string;
  post_response_script?: string;
  description?: string;
}

export type RequestBody =
  | { type: "none" }
  | { type: "json"; data: string }
  | { type: "raw"; data: string; content_type: string }
  | { type: "form_data"; fields: { key: string; value: { field_type: string; value?: string; path?: string }; enabled: boolean }[] }
  | { type: "url_encoded"; fields: KeyValuePair[] }
  | { type: "graphql"; query: string; variables?: string };

export type RequestAuth =
  | { type: "none" }
  | { type: "bearer"; token: string }
  | { type: "basic"; username: string; password: string }
  | { type: "api_key"; key: string; value: string; add_to: "header" | "query_param" };

export interface Environment {
  id: string;
  name: string;
  variables: EnvironmentVariable[];
}

export interface EnvironmentVariable {
  key: string;
  value: string;
  enabled: boolean;
  secret: boolean;
}

export interface Tab {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: QueryParam[];
  headers: HeaderEntry[];
  bodyType: RequestBodyType;
  body: string;
  formFields: FormDataField[];
  auth: AuthConfig;
  useHttps: boolean;
  isDirty: boolean;
  collectionId?: string;
  requestId?: string;
}
