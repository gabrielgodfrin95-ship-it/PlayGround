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
DEPLOYMENT_DIR="/home/runner/work/_temp/omgithub-web"

/usr/bin/time -p npm ci
/usr/bin/time -p mkdir -p "$BUILD_DIR"
/usr/bin/time -p cp index.html styles.css app.js "$BUILD_DIR/"
/usr/bin/time -p cp -R vendor "$BUILD_DIR/"
/usr/bin/time -p mkdir -p "$DEPLOYMENT_DIR"
/usr/bin/time -p env DEPLOYMENT_DIR="$DEPLOYMENT_DIR" node -e 'const fs=require("node:fs"); const path=require("node:path"); fs.writeFileSync(path.join(process.env.DEPLOYMENT_DIR,"deployment-output.json"), JSON.stringify({project:process.env.PROJECT_DIR,directory:path.join(process.env.PROJECT_DIR,"dist")}, null, 2)+"\n")'
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
