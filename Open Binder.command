#!/bin/zsh
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "Install Node.js 24 LTS from nodejs.org and open this file again."
  exit 1
fi
if [[ ! -f node_modules/qrcode-generator/package.json ]]; then
  npm ci --ignore-scripts --no-fund --no-audit
fi
node radiance-binder/control.mjs start
/usr/bin/open "http://127.0.0.1:${BINDER_PORT:-4867}/"
