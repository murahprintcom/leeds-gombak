# Bundles every file in ../site into worker/assets.js so the Pages worker can serve them.
import os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "site")
TYPES = {".html": "text/html; charset=utf-8", ".js": "application/javascript", ".webmanifest": "application/manifest+json",
         ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".css": "text/css"}
files = {}
for root, _, names in os.walk(SRC):
    for n in names:
        if n.startswith((".", "_")): continue
        p = os.path.join(root, n)
        rel = "/" + os.path.relpath(p, SRC).replace(os.sep, "/")
        files[rel] = {"t": TYPES.get(os.path.splitext(n)[1].lower(), "application/octet-stream"),
                      "b": base64.b64encode(open(p, "rb").read()).decode()}
open(os.path.join(HERE, "assets.js"), "w").write("export default " + json.dumps(files) + ";\n")
print(len(files), "files bundled")
