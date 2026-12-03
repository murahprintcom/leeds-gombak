#!/bin/bash
# Build and deploy to Cloudflare Pages (project: leeds-gombak, production branch: main).
# Needs a Cloudflare API token with Pages Edit + D1 Edit, sent as "Authorization: Bearer <token>".
# Set CF_TOKEN, or leave it unset where a proxy injects the token for api.cloudflare.com.
set -e; cd "$(dirname "$0")"
ACCOUNT=c418b6f663333f302c537a8c479d85cc
python3 build.py
mkdir -p out && npx --yes esbuild@0.24.0 worker.js --bundle --format=esm --minify --outfile=out/_worker.js
AUTH=(); [ -n "$CF_TOKEN" ] && AUTH=(-H "Authorization: Bearer $CF_TOKEN")
curl -s "${AUTH[@]}" -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/pages/projects/leeds-gombak/deployments" \
  --form-string 'manifest={}' --form-string 'branch=main' \
  -F '_worker.js=@out/_worker.js;filename=_worker.js;type=application/javascript+module' \
  | python3 -c "import sys,json;j=json.load(sys.stdin);print('ok' if j['success'] else j.get('errors'),(j.get('result') or {}).get('url',''))"
