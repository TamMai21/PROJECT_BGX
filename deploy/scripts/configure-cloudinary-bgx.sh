#!/usr/bin/env bash
set -Eeuo pipefail

namespace="${BGX_NAMESPACE:-bgx}"
secret_name="${BGX_RUNTIME_SECRET:-bgx-runtime}"

command -v kubectl >/dev/null
command -v python3 >/dev/null

read -r -p 'Cloudinary cloud name: ' CLOUDINARY_CLOUD_NAME
read -r -p 'Cloudinary API key: ' CLOUDINARY_API_KEY
read -r -s -p 'Cloudinary API secret: ' CLOUDINARY_API_SECRET
printf '\n'

if [[ -z "$CLOUDINARY_CLOUD_NAME" || -z "$CLOUDINARY_API_KEY" || -z "$CLOUDINARY_API_SECRET" ]]; then
  printf 'Cloudinary settings must all be provided. No changes made.\n' >&2
  exit 1
fi

export CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET
patch_file="$(mktemp)"
trap 'rm -f "$patch_file"; unset CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET' EXIT

python3 - "$patch_file" <<'PY'
import json
import os
import sys

with open(sys.argv[1], "w", encoding="utf-8") as patch_file:
    json.dump({"stringData": {
        "CLOUDINARY_CLOUD_NAME": os.environ["CLOUDINARY_CLOUD_NAME"],
        "CLOUDINARY_API_KEY": os.environ["CLOUDINARY_API_KEY"],
        "CLOUDINARY_API_SECRET": os.environ["CLOUDINARY_API_SECRET"],
    }}, patch_file)
PY

unset CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET
kubectl patch secret "$secret_name" \
  --namespace "$namespace" \
  --type=merge \
  --patch-file="$patch_file"
rm -f "$patch_file"
trap - EXIT

kubectl rollout restart deployment/server --namespace "$namespace"
kubectl rollout status deployment/server --namespace "$namespace" --timeout=180s
