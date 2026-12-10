# 0003. LIST endpoint gap — handoff to the Armorial-Core track

## Status

Accepted (2026-12-10)

## Context

The service-credential admin API has exactly four routes: create client,
replace scopes, issue replacement credential, retire credential. There is NO
read/list endpoint: an operator cannot enumerate existing clients, their
credential ids, or their scope grants through the API. A tester console can
work around this (the operator knows the ids they deployed), but a future
"what is currently issued?" view is impossible without a server-side GET.

This repository is frontend-only by decision: Armorial-Core is owned by a
separate development track, and this repo must not change it.

## Decision

- Ship the workbench WITHOUT a client roster. Templates cover the four write
  routes plus `/health`; nothing invents a read surface.
- Record the gap here as a written handoff to the Armorial-Core track:
  a Super Client-gated `GET /internal/oauth/clients` (list clients with
  credential ids and scopes, NEVER secrets) must first be specified in
  MC-Contract `docs/api/openapi/hrpauth-business.yaml`, then implemented in
  Armorial-Core, and only then gets a template + view here.
- Until that lands, operators inspect state via the upstream database or
  logs, not via this console.

## Consequences

- No fake roster UI that guesses state; the console never displays data it
  cannot actually fetch.
- When the LIST endpoint lands, the consumer-URL drift gate automatically
  covers the new template path; the ADR chain (contract → Core → here) keeps
  the order of work explicit.

## Evidence

- internal/logic/workbench.go::GetTemplates — four write routes + health, no read route.
- /home/lnb/Desktop/HA/hrpauth/Armorial-Core/main.go::main — admin route registration; only POST/PUT/DELETE credential routes exist.
- /home/lnb/Desktop/HA/MC-Contract/docs/api/openapi/hrpauth-business.yaml (field: /internal/oauth/clients) — contract surface with post/put/delete but no get.