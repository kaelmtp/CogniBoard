#!/usr/bin/env bash
set -euo pipefail

image_name="pm-mvp"
container_name="pm-mvp"
volume_name="pm-mvp-data"
env_args=()

if [ -f ".env" ]; then
  env_args=(--env-file ".env")
fi

docker build -t "$image_name" .
docker rm -f "$container_name" >/dev/null 2>&1 || true
docker run -d --name "$container_name" "${env_args[@]}" -p 8000:8000 -v "$volume_name:/app/data" "$image_name" >/dev/null

echo "Server running at http://127.0.0.1:8000"
