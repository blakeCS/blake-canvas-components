#!/bin/sh
# Joins the source files into one Tampermonkey script: dist/blake-components.user.js
set -e
cd "$(dirname "$0")"
mkdir -p dist
VERSION=$(sed -n "s/.*BK.version = '\(.*\)';.*/\1/p" src/tokens.js)
OUT=dist/blake-components.user.js
cat > "$OUT" <<EOF
// ==UserScript==
// @name         Blake Canvas Components
// @namespace    blake-canvas-components
// @version      $VERSION
// @description  Side panel that inserts Blake upper school page components into the Canvas editor.
// @match        https://blake.instructure.com/*
// @grant        unsafeWindow
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/blakeCS/blake-canvas-components/main/dist/blake-components.user.js
// @downloadURL  https://raw.githubusercontent.com/blakeCS/blake-canvas-components/main/dist/blake-components.user.js
// @noframes
// ==/UserScript==

EOF
cat src/tokens.js src/parts.js src/components.js src/form.js src/edit.js src/panel.js >> "$OUT"
echo "Built $OUT (version $VERSION)"
