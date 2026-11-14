# BGX production deployment on K3s

The production stack contains the Node.js server, user and employee portals,
scanner portal/API, one CPU-only YOLO/ONNX worker, MongoDB and Redis. RFID
serial access, MariaDB and Ollama are disabled. The Expo mobile application is
not a Kubernetes workload; it calls the public HTTPS API.

## Before the first deployment

1. Point these Cloudflare DNS records to the VPS public IP:
   `smartpark.cellvany.id.vn`, `employee.smartpark.cellvany.id.vn` and
   `scanner.smartpark.cellvany.id.vn`.
2. Verify the K3s node has the expected extra RAM/disk and that the
   `local-path` StorageClass exists.
3. Verify a `letsencrypt-prod` ClusterIssuer exists. If the cluster uses a
   different TLS mechanism, update `ingress.tls` in `values-production.yaml`
   before creating the Argo CD application.
4. GitHub repository Settings -> Actions -> General must allow workflows to
   read/write the repository so the release job can commit immutable image
   tags. GHCR packages must be public, or configure `imagePullSecrets`.
5. If the GitHub repository is private, register it in Argo CD using a newly
   generated credential. Never commit the credential or reuse a token that was
   exposed in a note, terminal transcript or screenshot.

Run the preflight script after increasing the VPS resources:

```bash
cd /home/deploy/deploy-bgx/PROJECT_BGX
bash deploy/scripts/preflight-k3s.sh
```

The script requires at least 12 GiB free disk for the first image pulls and
checks K3s, nginx ingress, Argo CD, `local-path` storage and the configured
Let's Encrypt issuer. It only reads cluster state.

## Create the runtime secret on the VPS

Do not commit real credentials. Generate fresh values and create the Secret:

```bash
kubectl create namespace bgx --dry-run=client -o yaml | kubectl apply -f -

MONGO_PASSWORD="$(openssl rand -hex 32)"
JWT_SECRET="$(openssl rand -hex 48)"
SCANNER_EVIDENCE_API_KEY="$(openssl rand -hex 48)"

kubectl create secret generic bgx-runtime \
  --namespace bgx \
  --from-literal=MONGO_ROOT_USERNAME=root \
  --from-literal=MONGO_ROOT_PASSWORD="$MONGO_PASSWORD" \
  --from-literal=JWT_SECRET="$JWT_SECRET" \
  --from-literal=SCANNER_EVIDENCE_API_KEY="$SCANNER_EVIDENCE_API_KEY" \
  --from-literal=JWT_EXPIRES_IN=1d \
  --dry-run=client -o yaml | kubectl apply -f -
```

Alternatively, the checked-in bootstrap script creates the same Secret without
printing generated values:

```bash
bash deploy/scripts/bootstrap-bgx.sh
```

Export optional mail or plate-recognition variables before running that script
when those application features are required. Configure Cloudinary credentials
without changing the other runtime Secret values by running:

The runtime Secret also contains `SCANNER_EVIDENCE_API_KEY`. Scanner_BE must use
the same value in its local `.env` when calling the internal parking-session API.
That API authenticates with this shared key and is registered before the JWT and
MongoDB role-permission middleware, so it does not need an `accessPolicies` entry.

```bash
bash deploy/scripts/configure-cloudinary-bgx.sh
```

The script prompts for the Cloudinary cloud name and API key, hides the API
secret, patches only the three Cloudinary fields, then restarts the BGX server.
Save the generated MongoDB password in a password manager. Changing it later
does not automatically change the root password already stored inside an
existing MongoDB PVC.

## Private GitHub repository and GHCR

Argo CD must be able to read the private repository. Create a new fine-grained
token with read-only access to this repository, put it in shell variables, and
create the repository Secret directly in the cluster:

```bash
read -r -p 'GitHub username: ' GITHUB_USERNAME
read -r -s -p 'New read-only GitHub token: ' GITHUB_TOKEN; echo

kubectl create secret generic bgx-github-repository \
  --namespace argocd \
  --from-literal=type=git \
  --from-literal=url=https://github.com/TamMai21/PROJECT_BGX.git \
  --from-literal=username="$GITHUB_USERNAME" \
  --from-literal=password="$GITHUB_TOKEN" \
  --dry-run=client -o yaml | \
kubectl label --local -f - \
  argocd.argoproj.io/secret-type=repository \
  -o yaml | kubectl apply -f -

unset GITHUB_TOKEN
```

The simplest image setup is to make the six `project-bgx-*` GHCR packages
public. If they must stay private, create a fine-grained token with package
read permission and let the bootstrap script attach an image pull Secret to
the `bgx` namespace:

```bash
export GHCR_USERNAME='TamMai21'
read -r -s -p 'GHCR read token: ' GHCR_TOKEN; echo
export GHCR_TOKEN
bash deploy/scripts/bootstrap-bgx.sh
unset GHCR_TOKEN
```

## First release

Merge the change into `prod` and wait for all CI and release jobs to become
green. The release workflow builds six immutable GHCR images, scans them, then
updates `values-production.yaml` with the source commit SHA.

On the VPS, update the checkout and create the Argo CD application once:

```bash
cd /home/deploy/deploy-bgx/PROJECT_BGX
git switch prod
git pull --ff-only origin prod

kubectl apply -f deploy/argocd/bgx-application.yaml
kubectl annotate application bgx \
  --namespace argocd \
  argocd.argoproj.io/refresh=hard \
  --overwrite
```

Watch the deployment:

```bash
kubectl get application bgx -n argocd -w
kubectl get pods,pvc,ingress -n bgx
kubectl get events -n bgx --sort-by=.lastTimestamp | tail -30
kubectl rollout status deployment/server -n bgx --timeout=300s
kubectl rollout status deployment/plate-ai -n bgx --timeout=600s
```

The first YOLO start can take several minutes on CPU. It has a five-minute
startup-probe allowance. Expected endpoints after DNS/TLS are ready:

- `https://smartpark.cellvany.id.vn`
- `https://employee.smartpark.cellvany.id.vn`
- `https://scanner.smartpark.cellvany.id.vn`

## Mobile application

`UI/mobile/.env.example` already targets the public smartpark HTTPS endpoint.
The normal CI exports an Android bundle to catch source/configuration errors.
To create an APK through EAS, add the repository secret `EXPO_TOKEN`, then run
the manual **Build Android APK** workflow. The token must belong to an Expo
account that can access the project ID declared in `UI/mobile/app.json`.

## Important data note

MongoDB starts with a new, empty 8 GiB PVC. This chart intentionally does not
run the legacy MariaDB migration or import deleted `data-db` files. Application
data must be created through the current application or imported separately
from an approved MongoDB dataset.
