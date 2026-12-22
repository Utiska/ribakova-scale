# The Ribakova Scale

An interactive longevity scenario explorer, dedicated to the creator's mother. The Ribakova Scale lets visitors explore how different assumptions about longevity breakthroughs might affect their hypothetical lifespan and compare personal, scientific and community forecasts.

**Live project:** https://ribakova-scale.utis.chatgpt.site/

## Explore locally

Requires Python 3 for this simple static preview; no package installation is required.

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. The browser interface and its local scenario tools are available here; server-backed membership and community features require the API and database described below.

## Source structure

- `dist/index.html`: main interactive application, including HTML, styles, JavaScript and scenario data.
- `dist/watch.html`: companion Longevity Watch interface.
- `dist/*.png`: visual assets.
- `worker/member-api.mjs`: member and community forecast API.
- `drizzle/`: SQLite-compatible database migrations (schema only).
- `build.cjs`: builds the server Worker with Node.js; run `node build.cjs` to regenerate `dist/server/index.js`.

## Hosting and security

The original project uses ChatGPT Sites hosting and a Cloudflare Worker-style runtime with a D1 database binding named `DB`. This export deliberately omits its private deployment identity, prior repository history and any live member records. Default example birth dates have been generalized for privacy.

The member API relies on trusted identity headers injected by the original hosting infrastructure. **Do not deploy this API directly on a public server without implementing a trusted authentication boundary that strips untrusted client-supplied identity headers.** For independent hosting, configure your own verified authentication, a fresh database, migrations and deployment settings; do not connect to the original production database.

GitHub Pages can serve static assets, but cannot run the member API or D1 database. Adjust absolute paths if hosting under a repository subpath.

## Contributions

Issues and pull requests are welcome. Please explain proposed changes and include clear reproduction or validation steps when relevant. Never submit personal profile data, API keys, secrets or production database exports.

The forecasts are exploratory scenarios, not clinically validated lifespan predictions or medical advice.

## License

MIT license for original software code, subject to the copyright holder's approval. Artwork and third-party content are not included in the code license; review their rights before redistribution.
