#!/usr/bin/env bash
set -euo pipefail

source dependencies.sh

mkdir -p ~/.byond/bin
curl -fsSL "https://github.com/tgstation/rust-g/releases/download/${RUST_G_VERSION}/librust_g.so" -o ~/.byond/bin/librust_g.so
echo "${RUST_G_SHA256}  $HOME/.byond/bin/librust_g.so" | sha256sum -c -
chmod +x ~/.byond/bin/librust_g.so
ldd ~/.byond/bin/librust_g.so
