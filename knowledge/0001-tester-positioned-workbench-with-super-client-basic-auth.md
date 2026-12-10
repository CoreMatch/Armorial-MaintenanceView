# 0001. Tester-positioned operator workbench with Super Client Basic auth

## Status

Accepted (2026-12-10)

## Context

Armorial-Core issues and retires OAuth service credentials through a Super
Client-gated admin API. The operator who deploys those credentials is always
technical (the person wiring a service into the OAuth realm), never a
non-technical manager. A manager-style console (rosters, wizards, "manage
credentials" abstractions) would hide exactly what this operator needs to
see: the raw request, the raw response, the error envelope, the request_id.
The player-facing Armorial-WebUI and the Cupbearer-WebUI ops panel are the
wrong homes — this surface is deployment tooling for the auth service itself.

The admin API authenticates the Super Client with HTTP Basic on every route
(no session, no CSRF): the id comes from the upstream config
(`oauth2.super_client_id`, default `hrpauth-internal-super`) and the secret is
compared constant-time against the upstream config value.

## Decision

- This repository is a standalone Wails desktop app,
  `Armorial-Maintenance`, built **like a tester, not a manager**: an endpoint
  workbench with editable method/path/raw-JSON body, a raw response inspector
  (status, headers, body, duration, request_id), a replayable request history,
  and copy-as-curl export. No wizards, no roster screens.
- The Go side attaches HTTP Basic from `super_client_id` /
  `super_client_secret` in `config.yaml` to every authenticated request;
  `/health` is probed WITHOUT credentials to prove it stays level-0.
- Free-form paths are allowed (tester freedom). The endpoint templates mirror
  the contract surface one-to-one and are the surface the MC-Contract
  consumer-URL checker extracts.
- The API contract's single source of truth is MC-Contract
  `docs/api/openapi/hrpauth-business.yaml`; this repo never defines API shape.

## Consequences

- The operator sees HTTP 4xx/5xx as data (status + envelope), never as a
  swallowed tool error; debugging a deployment is copy-paste-reproducible via
  curl.
- `config.yaml` holds the Super Client secret in plain text next to the
  binary; the committed file is a placeholder
  (`REPLACE_WITH_SUPER_CLIENT_SECRET`). Protect the file; backups inherit the
  same sensitivity (0004).
- Adding an admin endpoint upstream means adding a template here; the
  consumer-URL drift gate turns red if a template path loses its contract
  target.

## Evidence

- main.go::main — Wails entry embedding frontend/dist, binding the single App.
- wails.json (field: outputfilename) — binary name `Armorial-Maintenance`.
- config.yaml (field: super_client_id) — Super Client id, default `hrpauth-internal-super`.
- config.yaml (field: super_client_secret) — committed placeholder secret.
- internal/config/config.go::DefaultSuperClientID — fallback id when config.yaml is missing.
- internal/logic/workbench.go::doRaw — Basic auth attachment and raw response capture.
- internal/logic/workbench.go::GetTemplates — contract-mirroring endpoint templates.
- frontend/src/App.tsx::menuItems — Workbench / History / Config views only.
- /home/lnb/Desktop/HA/hrpauth/Armorial-Core/controllers/service_credentials.go::requireSuperClient — server-side Basic gate this console authenticates against.
- /home/lnb/Desktop/HA/hrpauth/Armorial-Core/config/migrations.go::migrateV3ToV4 — upstream default `hrpauth-internal-super`.