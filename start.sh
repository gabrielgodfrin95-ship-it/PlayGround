#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
cd "$PROJECT_DIR"
export PROJECT_DIR

PORT="${PORT:-3000}"
if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer between 1 and 65535." >&2
  exit 1
fi

BUILD_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
mkdir -p "$DEPLOYMENT_DIR"

# Install and produce a complete, self-contained static directory.
/usr/bin/time -p npm ci
/usr/bin/time -p rm -rf "$BUILD_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR/vendor"
/usr/bin/time -p cp index.html styles.css app.js "$BUILD_DIR/"
/usr/bin/time -p cp -R vendor/. "$BUILD_DIR/vendor/"

/usr/bin/time -p env PROJECT_DIR="$PROJECT_DIR" DEPLOYMENT_DIR="$DEPLOYMENT_DIR" BUILD_DIR="$BUILD_DIR" node - <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const deploymentDir = process.env.DEPLOYMENT_DIR;
const projectDir = path.resolve(process.env.PROJECT_DIR);
const buildDir = path.resolve(process.env.BUILD_DIR);
if (!buildDir.startsWith(projectDir + path.sep)) throw new Error('Built directory must be inside PROJECT_DIR');
fs.mkdirSync(deploymentDir, { recursive: true });
fs.writeFileSync(path.join(deploymentDir, 'deployment-output.json'), JSON.stringify({
  project: projectDir,
  directory: buildDir
}, null, 2) + '\n');
NODE

# The server owns the foreground process; tmux keeps it running.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
