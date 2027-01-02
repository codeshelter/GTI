#!/usr/bin/env bash
# Installs or updates the Nusa Kirana game server on Debian or Ubuntu. Run as root from a clone of the repository:
#   bash server/setup.sh
# Running it again updates the game and keeps the accounts and saves (a copy of the data is made first).
set -euo pipefail

DIR="${NK_DIR:-/opt/nusakirana}"      # where everything lives
PORT="${NK_PORT:-8090}"
VERSION=0.40.6
SUM_AMD64=0e1f609158ed945f809f8a02ae012aa0427129c66ebb63c1aee76f2c0309373f
SUM_ARM64=d22c66ceb67ca92b7d767f36d826e848a276bcfa3c197ead20bf87c42208984f
SRC="$(cd "$(dirname "$0")/.." && pwd)"

[ -f "$SRC/index.html" ] || { echo "index.html not found: run this from a clone of the repository." >&2; exit 1; }
case "$(uname -m)" in
  x86_64) ARCH=amd64; SUM=$SUM_AMD64 ;;
  aarch64|arm64) ARCH=arm64; SUM=$SUM_ARM64 ;;
  *) echo "Unsupported processor: $(uname -m)" >&2; exit 1 ;;
esac

SERVICE=nusakirana
USE_SYSTEMD=0
[ -z "${NK_DIR:-}" ] && command -v systemctl >/dev/null && [ -d /run/systemd/system ] && USE_SYSTEMD=1
[ "$USE_SYSTEMD" = 1 ] && [ "$(id -u)" != 0 ] && { echo "Run as root." >&2; exit 1; }

if ! command -v curl >/dev/null || ! command -v unzip >/dev/null; then apt-get update -qq && apt-get install -y -qq curl unzip ca-certificates; fi
mkdir -p "$DIR"

if [ "$("$DIR/pocketbase" --version 2>/dev/null || true)" != "pocketbase version $VERSION" ]; then
  TMP="$(mktemp -d)"
  curl -fsSL -o "$TMP/pb.zip" "https://github.com/pocketbase/pocketbase/releases/download/v$VERSION/pocketbase_${VERSION}_linux_$ARCH.zip"
  echo "$SUM  $TMP/pb.zip" | sha256sum -c - >/dev/null || { echo "The download does not match its checksum." >&2; exit 1; }
  unzip -oq "$TMP/pb.zip" pocketbase -d "$DIR"
  rm -rf "$TMP"
fi

[ "$USE_SYSTEMD" = 1 ] && systemctl stop $SERVICE 2>/dev/null || true
if [ -d "$DIR/pb_data" ]; then
  mkdir -p "$DIR/backups"
  tar -czf "$DIR/backups/before-update-$(date +%Y%m%d-%H%M%S).tar.gz" -C "$DIR" pb_data
fi

rm -rf "$DIR/pb_migrations" "$DIR/pb_hooks" "$DIR/pb_public"
cp -r "$SRC/server/pb_migrations" "$SRC/server/pb_hooks" "$SRC/server/pb_public" "$DIR/"
# the marker tells this copy of the game that it may offer accounts
sed '0,/<head>/s//<head>\n<meta name="nk-accounts">/' "$SRC/index.html" > "$DIR/pb_public/index.html"
# what the game fetches while playing: the detailed streets, vehicles, people and the photo surfaces
for d in jalan vehicles people nyata suara; do cp -r "$SRC/$d" "$DIR/pb_public/"; done

FLAGS=(--dir="$DIR/pb_data" --migrationsDir="$DIR/pb_migrations" --hooksDir="$DIR/pb_hooks" --automigrate=false)
# a missing file must be "not found": the game page in its place would be kept by Cloudflare for hours, also after an update brings the file
SERVE=(--publicDir="$DIR/pb_public" --indexFallback=false "${FLAGS[@]}")
"$DIR/pocketbase" migrate up "${FLAGS[@]}" >/dev/null

# the marker is written only once the administrator exists, so an interrupted first run asks again
if [ ! -f "$DIR/.admin-created" ]; then
  EMAIL="${NK_ADMIN_EMAIL:-}"; PASS="${NK_ADMIN_PASSWORD:-}"
  [ -n "$EMAIL" ] || read -rp "Administrator email: " EMAIL
  [ -n "$PASS" ] || { read -rsp "Administrator password (10 or more characters): " PASS; echo; }
  "$DIR/pocketbase" superuser upsert "$EMAIL" "$PASS" "${FLAGS[@]}" >/dev/null || { echo "Could not create the administrator. Run the script again." >&2; exit 1; }
  touch "$DIR/.admin-created"
fi

if [ "$USE_SYSTEMD" = 1 ]; then
  id nusakirana >/dev/null 2>&1 || useradd --system --home-dir "$DIR" --shell /usr/sbin/nologin nusakirana
  chown -R nusakirana: "$DIR/pb_data"
  cat > /etc/systemd/system/$SERVICE.service <<UNIT
[Unit]
Description=Nusa Kirana game server
After=network-online.target
Wants=network-online.target

[Service]
User=nusakirana
ExecStart=$DIR/pocketbase serve --http=0.0.0.0:$PORT ${SERVE[*]}
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DIR/pb_data

[Install]
WantedBy=multi-user.target
UNIT
  systemctl daemon-reload
  systemctl enable --now $SERVICE
  sleep 3
  systemctl is-active --quiet $SERVICE || { echo "The service did not stay up. See: journalctl -u $SERVICE" >&2; exit 1; }
  echo "Running. On your home network open http://$(hostname -I | awk '{print $1}'):$PORT/ for the game and add /_/ for administration."
else
  echo "Installed in $DIR. Start it with:"
  echo "$DIR/pocketbase serve --http=127.0.0.1:$PORT ${SERVE[*]}"
fi
