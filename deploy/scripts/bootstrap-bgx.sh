#!/usr/bin/env bash
set -Eeuo pipefail

namespace="${BGX_NAMESPACE:-bgx}"
runtime_secret="${BGX_RUNTIME_SECRET:-bgx-runtime}"

command -v kubectl >/dev/null
command -v openssl >/dev/null

kubectl create namespace "$namespace" --dry-run=client -o yaml | kubectl apply -f -

if [[ -z "${MONGO_ROOT_PASSWORD:-}" ]]; then
  MONGO_ROOT_PASSWORD="$(kubectl get secret "$runtime_secret" \
    --namespace "$namespace" \
    -o jsonpath='{.data.MONGO_ROOT_PASSWORD}' 2>/dev/null | base64 --decode || true)"
  if [[ -z "$MONGO_ROOT_PASSWORD" ]]; then
    read -r -s -p 'New MongoDB root password (leave blank to generate): ' MONGO_ROOT_PASSWORD
    printf '\n'
  fi
fi
MONGO_ROOT_PASSWORD="${MONGO_ROOT_PASSWORD:-$(openssl rand -hex 32)}"

if [[ -z "${JWT_SECRET:-}" ]]; then
  JWT_SECRET="$(kubectl get secret "$runtime_secret" \
    --namespace "$namespace" \
    -o jsonpath='{.data.JWT_SECRET}' 2>/dev/null | base64 --decode || true)"
fi
JWT_SECRET="${JWT_SECRET:-$(openssl rand -hex 48)}"

secret_args=(
  create secret generic "$runtime_secret"
  --namespace "$namespace"
  --from-literal=MONGO_ROOT_USERNAME="${MONGO_ROOT_USERNAME:-root}"
  --from-literal=MONGO_ROOT_PASSWORD="$MONGO_ROOT_PASSWORD"
  --from-literal=JWT_SECRET="$JWT_SECRET"
  --from-literal=JWT_EXPIRES_IN="${JWT_EXPIRES_IN:-1d}"
  --from-literal=PLATE_RECOGNIZER_API_KEY="${PLATE_RECOGNIZER_API_KEY:-}"
  --from-literal=MAILUSER="${MAILUSER:-}"
  --from-literal=MAILUSER_PASSWORD="${MAILUSER_PASSWORD:-}"
  --from-literal=BUCKET_NAME="${BUCKET_NAME:-}"
  --from-literal=BUCKET_REGION="${BUCKET_REGION:-}"
  --from-literal=ACCESS_KEY="${ACCESS_KEY:-}"
  --from-literal=SECRET_KEY="${SECRET_KEY:-}"
  --dry-run=client
  -o yaml
)

kubectl "${secret_args[@]}" | kubectl apply -f -

if [[ -n "${GHCR_USERNAME:-}" && -n "${GHCR_TOKEN:-}" ]]; then
  kubectl create secret docker-registry ghcr-credentials \
    --namespace "$namespace" \
    --docker-server=ghcr.io \
    --docker-username="$GHCR_USERNAME" \
    --docker-password="$GHCR_TOKEN" \
    --dry-run=client -o yaml | kubectl apply -f -
  kubectl patch serviceaccount default \
    --namespace "$namespace" \
    --type merge \
    -p '{"imagePullSecrets":[{"name":"ghcr-credentials"}]}'
  printf 'Created ghcr-credentials and attached it to the namespace default ServiceAccount.\n'
fi

printf '\nRuntime secret %s/%s is ready. Store the MongoDB password safely.\n' "$namespace" "$runtime_secret"
