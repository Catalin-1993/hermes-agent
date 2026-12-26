#!/bin/sh
# Bundles src/ (+ the vendored hls.js) into the single plugin.js Brain loads.
# Usage: ./build.sh /path/to/esbuild     (the one in the Brain repo's node_modules/.bin works)
# The loader only accepts imports of @hermes/plugin-sdk and react, so both stay external.
set -eu
ESBUILD="${1:?path to esbuild}"
cd "$(dirname "$0")"
"$ESBUILD" src/plugin.js --bundle --format=esm --target=chrome120 \
  --external:@hermes/plugin-sdk --external:react --external:react/jsx-runtime \
  --legal-comments=none --minify-whitespace --minify-syntax --minify-identifiers --outfile=plugin.js --log-level=warning
echo "plugin.js: $(wc -c < plugin.js) bytes (Brain's loader limit on older shells: 524288)"
