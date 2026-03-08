# Columbi

A desktop API client built with Tauri, React, and Rust. Like Postman, but it's a pigeon.

> *Columbidae is a bird family consisting of doves and pigeons. It is the only family in the order Columbiformes.*
>
> *During World War I and II, carrier pigeons were used to deliver critical messages across enemy lines. A pigeon named Cher Ami saved nearly 200 soldiers in 1918 by delivering a message despite being shot through the breast, blinded in one eye, and left hanging by a ligament on one leg. She was awarded the Croix de Guerre for heroic service.*

## Features

- **Request builder** — GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD
- **Query params** — bidirectional sync with URL bar
- **Headers** — autocomplete for common headers
- **Body types** — JSON, Raw, Form Data, URL-encoded, GraphQL
- **Auth** — Bearer Token, Basic Auth, API Key
- **Response viewer** — pretty/raw body, headers, cookies, timing
- **Tabs** — multiple requests open at once with dirty indicators
- **Collections** — organize and save requests to disk (JSON files, git-friendly)
- **Environments** — variable sets with `{{variable}}` interpolation
- **Sharing** — copy as cURL, copy/import as Columbi JSON, smart paste detection
- **HTTPS toggle** — one-click protocol switching on the URL bar

## Prerequisites

You need three things installed: **Rust**, **Node.js**, and **pnpm**.

### Rust

Install via rustup (all platforms):

```
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

On Windows, download and run [rustup-init.exe](https://rustup.rs) instead.

After installing, restart your terminal and verify:

```
rustc --version
cargo --version
```

### Node.js

Install Node.js 18+ from [nodejs.org](https://nodejs.org) or via a version manager like [fnm](https://github.com/Schniz/fnm) or [nvm](https://github.com/nvm-sh/nvm).

Verify:

```
node --version
```

### pnpm

Install pnpm (fast Node package manager):

```
npm install -g pnpm
```

Verify:

```
pnpm --version
```

### Linux only: system libraries

Tauri needs some system dev packages on Linux. These are NOT needed on Windows or Mac.

**Debian/Ubuntu:**

```
sudo apt install libgtk-3-dev libwebkit2gtk-4.1-dev librsvg2-dev libsoup-3.0-dev
```

**Fedora:**

```
sudo dnf install gtk3-devel webkit2gtk4.1-devel librsvg2-devel libsoup3-devel
```

**Arch:**

```
sudo pacman -S gtk3 webkit2gtk-4.1 librsvg libsoup3
```

## Setup

Clone the repo and install dependencies:

```
git clone <repo-url>
cd postman-clone
pnpm install
```

## Run

Start the dev server (compiles Rust + launches the app window):

```
pnpm tauri dev
```

First run takes a few minutes to compile the Rust backend. Subsequent runs are fast.

## Build

To build a standalone binary:

```
pnpm tauri build
```

The output goes to `src-tauri/target/release/bundle/`. You'll get:
- **Linux**: `.deb` and `.AppImage`
- **Mac**: `.dmg`
- **Windows**: `.msi` and `.exe`

## Project structure

```
crates/core/       Shared Rust library (HTTP client, types, variables)
crates/cli/        CLI binary (stub)
crates/mcp-server/ MCP server binary (stub)
src-tauri/         Tauri desktop app (Rust commands, state)
src/               React frontend (components, stores, types)
```

## Data storage

Everything is stored as JSON files in `~/.columbi-workspace/`. Collections are individual JSON files — easy to back up, version control, or share.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl+T | New tab |
| Ctrl+W | Close tab |
| Ctrl+Enter | Send request |
| Ctrl+S | Save to collection |
| Ctrl+/ | Toggle sidebar |
