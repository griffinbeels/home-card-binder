#!/bin/zsh
set -e
cd "$(dirname "$0")/radiance-binder"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node control.mjs stop
