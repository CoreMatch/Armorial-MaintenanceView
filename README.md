<div align="center">
  <img src="frontend/src/assets/images/logo-universal.png" alt="Armorial MaintenanceView" width="180">
  <h1>Armorial MaintenanceView</h1>
  <p><strong>Service credentials, tested like an operator.</strong></p>
  <p><a href="./README.zh-CN.md">简体中文</a></p>
</div>

Armorial MaintenanceView is a Wails desktop workbench for the Armorial-Core
service-credential admin API. It is built like a tester, not a manager: the
deployer is always technical, so the console shows raw requests and raw
responses instead of wizards and rosters.

## What it does

- **Endpoint workbench.** Templates mirror the contract one-to-one (create
  client, replace scopes, issue replacement credential, retire credential,
  health). Method, path, and raw JSON body stay editable — free-form requests
  are allowed.
- **Raw response inspector.** Status, headers, body (pretty or raw), duration,
  and `meta.request_id`. HTTP 4xx/5xx is shown as-is, never swallowed. A
  `client_secret` in a response gets a shown-once warning and a copy button.
- **Replayable history.** The last 100 requests, newest first, with full
  request/response pairs. Replay into the workbench or export as curl.
- **Config & probes.** Edit `config.yaml` (upstream URL + Super Client
  credentials) with timestamped backups and restore; probe `/health`
  (unauthenticated) and the Super Client auth (side-effect-free 400-vs-401).

## Build

```bash
cd frontend && npm ci && npm run build && cd ..
wails build
```

The binary reads `config.yaml` from its working directory; the committed file
is a placeholder — set `super_client_secret` locally before use.

## Scope

Deployment tooling for the auth service's service credentials only. No player
surface, no registry/relay views, and no client roster: the upstream API has
no LIST endpoint yet (see knowledge/0003 for the handoff to the Armorial-Core
track).

## Learn more

- [Armorial Contract](https://github.com/CoreMatch/MC-Contract) — the API
  single source of truth (`docs/api/openapi/hrpauth-business.yaml`)
- [Armorial-Core](https://github.com/CoreMatch/Armorial-Core) — the auth
  service this console operates
- [Armorial Wiki](https://wiki.mcnb.dev/) — developer documentation

## License and provenance

No license is declared in this repository. The visual is the existing
`frontend/src/assets/images/logo-universal.png` asset shared with the sibling
MatchCoreArena-MaintenanceView console.