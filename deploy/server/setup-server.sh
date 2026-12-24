#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 24.04 VPS as a single-node Kubernetes (k3s) cluster for the GAAP site.
# Copy the deploy/ folder to the server, then run with sudo:
#
#   sudo SITE_DOMAIN=example.tn ACME_EMAIL=you@example.tn \
#        DEPLOY_KEY="ssh-ed25519 AAAA... github-actions" \
#        bash deploy/server/setup-server.sh
#
# Optional: GHCR_PULL_TOKEN=<token with read:packages> if the container image is kept private.
# Safe to run again: every step checks before it changes anything.
set -euo pipefail

: "${SITE_DOMAIN:?set SITE_DOMAIN, the bare domain such as example.tn}"
: "${ACME_EMAIL:?set ACME_EMAIL, for certificate expiry notices}"
: "${DEPLOY_KEY:?set DEPLOY_KEY, the public half of the key GitHub Actions deploys with}"
K3S_VERSION=${K3S_VERSION:-v1.37.4+k3s1}
CERT_MANAGER_VERSION=${CERT_MANAGER_VERSION:-v1.22.0}
NS=gaap
[ "$(id -u)" -eq 0 ] || { echo "run as root or with sudo" >&2; exit 1; }
[[ "$SITE_DOMAIN" =~ ^[a-z0-9.-]+$ ]] || { echo "SITE_DOMAIN must be a bare domain, no https:// and no www" >&2; exit 1; }
here=$(cd "$(dirname "$0")/.." && pwd)        # the deploy/ folder
export DEBIAN_FRONTEND=noninteractive

echo "== packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ufw fail2ban unattended-upgrades curl

echo "== firewall: SSH, HTTP, HTTPS only. The Kubernetes API (6443) stays closed to the internet."
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw allow from 10.42.0.0/16 to any   # k3s pod network
ufw allow from 10.43.0.0/16 to any   # k3s service network
ufw --force enable

echo "== fail2ban: block repeated SSH login failures"
cat > /etc/fail2ban/jail.d/sshd.local <<'JAIL'
[sshd]
enabled = true
maxretry = 5
findtime = 10m
bantime = 1h
JAIL
systemctl enable --now fail2ban
systemctl restart fail2ban

echo "== automatic security updates"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'APT'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT
systemctl enable --now unattended-upgrades

echo "== k3s $K3S_VERSION (Kubernetes with Traefik ingress and metrics-server built in)"
if ! command -v k3s >/dev/null; then
	curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION="$K3S_VERSION" sh -s - server \
		--secrets-encryption \
		--write-kubeconfig-mode 600
fi
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
until grep -q " Ready" <<< "$(kubectl get nodes 2>/dev/null)"; do sleep 3; done
kubectl -n kube-system rollout status deploy/traefik --timeout=300s 2>/dev/null \
	|| { sleep 30; kubectl -n kube-system rollout status deploy/traefik --timeout=300s; }

echo "== cert-manager $CERT_MANAGER_VERSION (HTTPS certificates from Let's Encrypt)"
kubectl apply -f "https://github.com/cert-manager/cert-manager/releases/download/$CERT_MANAGER_VERSION/cert-manager.yaml"
kubectl -n cert-manager rollout status deploy/cert-manager-webhook --timeout=300s
sed "s/__ACME_EMAIL__/$ACME_EMAIL/" "$here/k8s/cluster/cluster-issuer.yaml" | kubectl apply -f -

echo "== Traefik keeps the visitor's address, so the visit counter can tell where visits come from"
kubectl apply -f "$here/k8s/cluster/traefik-config.yaml"

echo "== namespace '$NS', restricted to non-root, locked-down pods"
kubectl create namespace "$NS" --dry-run=client -o yaml | kubectl apply -f -
kubectl label namespace "$NS" --overwrite \
	pod-security.kubernetes.io/enforce=restricted \
	pod-security.kubernetes.io/warn=restricted \
	pod-security.kubernetes.io/audit=restricted

echo "== secrets: created once, never overwritten, never shown"
if ! kubectl -n "$NS" get secret gaap-db >/dev/null 2>&1; then
	pw=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
	key=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
	kubectl -n "$NS" create secret generic gaap-db --from-literal=password="$pw"
	kubectl -n "$NS" create secret generic gaap-app \
		--from-literal=DATABASE_URL="postgresql://gaap:$pw@postgres:5432/gaap" \
		--from-literal=APP_KEY="$key"
	unset pw key
	echo "created. Keep a copy of APP_KEY with your backups (without it, two-factor has to be set up again):"
	echo "  kubectl -n $NS get secret gaap-app -o jsonpath='{.data.APP_KEY}' | base64 -d"
fi

echo "== deploy account: may manage the site in '$NS' and nothing else"
kubectl apply -f - <<YAML
apiVersion: v1
kind: ServiceAccount
metadata: { name: deployer, namespace: $NS }
---
apiVersion: v1
kind: Secret
metadata:
  name: deployer-token
  namespace: $NS
  annotations: { kubernetes.io/service-account.name: deployer }
type: kubernetes.io/service-account-token
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: deployer, namespace: $NS }
rules:
  - apiGroups: [apps]
    resources: [deployments, statefulsets]
    verbs: [get, list, watch, create, update, patch]
  - apiGroups: [apps]
    resources: [replicasets, controllerrevisions]
    verbs: [get, list, watch]
  - apiGroups: [batch]
    resources: [cronjobs]
    verbs: [get, list, watch, create, update, patch]
  - apiGroups: [batch]
    resources: [jobs]
    verbs: [get, list, watch]
  - apiGroups: [""]
    resources: [pods, pods/log, events]
    verbs: [get, list, watch]
  - apiGroups: [""]
    resources: [services, configmaps, persistentvolumeclaims]
    verbs: [get, list, watch, create, update, patch]
  - apiGroups: [networking.k8s.io]
    resources: [ingresses, networkpolicies]
    verbs: [get, list, watch, create, update, patch]
  - apiGroups: [policy]
    resources: [poddisruptionbudgets]
    verbs: [get, list, watch, create, update, patch]
  - apiGroups: [autoscaling]
    resources: [horizontalpodautoscalers]
    verbs: [get, list, watch, create, update, patch]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: deployer, namespace: $NS }
roleRef: { apiGroup: rbac.authorization.k8s.io, kind: Role, name: deployer }
subjects: [{ kind: ServiceAccount, name: deployer, namespace: $NS }]
YAML
until token=$(kubectl -n "$NS" get secret deployer-token -o jsonpath='{.data.token}' 2>/dev/null) && [ -n "$token" ]; do sleep 2; done
ca=$(kubectl config view --raw -o jsonpath='{.clusters[0].cluster.certificate-authority-data}')

if [ -n "${GHCR_PULL_TOKEN:-}" ]; then
	echo "== private image: pull secret for ghcr.io"
	kubectl -n "$NS" create secret docker-registry ghcr-pull --docker-server=ghcr.io \
		--docker-username=token --docker-password="$GHCR_PULL_TOKEN" --dry-run=client -o yaml | kubectl apply -f -
	kubectl -n "$NS" patch serviceaccount default -p '{"imagePullSecrets":[{"name":"ghcr-pull"}]}'
fi

echo "== deploy user (no password, no sudo, key only)"
id deploy >/dev/null 2>&1 || adduser --disabled-password --gecos "" deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh /home/deploy/.kube
# 'restrict' turns off port forwarding, agent forwarding and terminals for this key.
echo "restrict $DEPLOY_KEY" > /home/deploy/.ssh/authorized_keys
cat > /home/deploy/.kube/config <<KUBE
apiVersion: v1
kind: Config
clusters:
  - name: k3s
    cluster: { server: "https://127.0.0.1:6443", certificate-authority-data: "$ca" }
users:
  - name: deployer
    user: { token: "$(echo "$token" | base64 -d)" }
contexts:
  - name: gaap
    context: { cluster: k3s, user: deployer, namespace: $NS }
current-context: gaap
KUBE
chown deploy:deploy /home/deploy/.ssh/authorized_keys /home/deploy/.kube/config
chmod 600 /home/deploy/.ssh/authorized_keys /home/deploy/.kube/config
sudo -u deploy kubectl --kubeconfig /home/deploy/.kube/config auth can-i patch deployments >/dev/null \
	&& echo "deploy account works"

echo "== SSH: keys only"
# Only once the admin who ran this can already log in with a key, so nobody gets locked out.
admin=${SUDO_USER:-root}
admin_home=$(getent passwd "$admin" | cut -d: -f6)
if [ -s "$admin_home/.ssh/authorized_keys" ]; then
	cat > /etc/ssh/sshd_config.d/99-hardening.conf <<'SSHD'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
MaxAuthTries 4
SSHD
	sshd -t
	systemctl reload ssh 2>/dev/null || systemctl reload sshd
	echo "password logins are off"
else
	echo "WARNING: $admin has no SSH key in $admin_home/.ssh/authorized_keys."
	echo "Password logins stay on. Add your key, then run this script again."
fi

echo
echo "Done. Next:"
echo "  1. Point the DNS A records of $SITE_DOMAIN and www.$SITE_DOMAIN at this server."
echo "  2. Run the 'Deploy' workflow on GitHub. The certificate is issued within a minute or two of the first deploy."
echo "     The first deploy also builds the site, which takes a few minutes."
echo "  3. The VPS_KNOWN_HOSTS secret (the server's identity, so GitHub can tell it is really this machine):"
ip=$(hostname -I | awk '{print $1}')
ssh-keyscan -t ed25519 localhost 2>/dev/null | sed "s/^localhost/$ip/"
echo "  4. The first dashboard account, once the deploy finished:"
echo "     sudo kubectl -n $NS exec deploy/api -- node src/cli.ts create-user you@$SITE_DOMAIN \"Your Name\" admin"
