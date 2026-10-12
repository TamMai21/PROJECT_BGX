#!/usr/bin/env bash
set -Eeuo pipefail

failures=0

check() {
  local description="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    printf '[OK]   %s\n' "$description"
  else
    printf '[FAIL] %s\n' "$description" >&2
    failures=$((failures + 1))
  fi
}

for command_name in kubectl git openssl; do
  check "command available: ${command_name}" command -v "$command_name"
done

check 'K3s/Kubernetes API is reachable' kubectl cluster-info
check 'nginx IngressClass exists' kubectl get ingressclass nginx
check 'local-path StorageClass exists' kubectl get storageclass local-path
check 'Argo CD namespace exists' kubectl get namespace argocd
check 'Argo CD Application CRD exists' kubectl get crd applications.argoproj.io
check 'host nginx is active' systemctl is-active --quiet nginx
check 'certbot is installed' command -v certbot
check 'ingress-nginx HTTP NodePort 30080 exists' bash -c '
  kubectl get svc -n ingress-nginx -o go-template='"'"'{{range .items}}{{range .spec.ports}}{{if eq .name "http"}}{{.nodePort}}{{"\n"}}{{end}}{{end}}{{end}}'"'"' | grep -qx 30080
'
# Check Host-header HTTP routes on loopback after BGX is deployed.

available_kib="$(df -Pk /var/lib/rancher/k3s 2>/dev/null | awk 'NR==2 {print $4}')"
if [[ -z "$available_kib" ]]; then
  available_kib="$(df -Pk / | awk 'NR==2 {print $4}')"
fi

if (( available_kib >= 12 * 1024 * 1024 )); then
  printf '[OK]   at least 12 GiB disk is available to K3s\n'
else
  printf '[FAIL] less than 12 GiB disk is available to K3s\n' >&2
  failures=$((failures + 1))
fi

available_mem_kib="$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)"
if (( available_mem_kib >= 3 * 1024 * 1024 )); then
  printf '[OK]   at least 3 GiB memory is currently available\n'
else
  printf '[WARN] less than 3 GiB memory is currently available; YOLO rollout may be slow\n' >&2
fi

if (( failures > 0 )); then
  printf '\nPreflight failed with %d required check(s). Fix them before deploying BGX.\n' "$failures" >&2
  exit 1
fi

printf '\nBGX K3s preflight passed.\n'
