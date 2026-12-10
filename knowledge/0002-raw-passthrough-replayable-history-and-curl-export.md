# 0002. Raw passthrough, replayable history, and curl export

## Status

Accepted (2026-12-10)

## Context

A tester-style console lives or dies by fidelity: if the tool normalizes,
hides, or "handles" an upstream error, the operator cannot diagnose the
deployment. The credential API has semantics that MUST stay visible:
`client_secret` is shown exactly once (201), repeated client creation is 409
(not a rotation), scope removal and credential retirement revoke tokens
atomically, and retirement is idempotent. Every response carries
`meta.request_id` for cross-referencing upstream logs, and `Cache-Control:
no-store`.

## Decision

- `SendRequest` returns the raw status, headers, body and duration for ANY
  HTTP status; only transport failures populate `RawResponse.Error`. The body
  is sent verbatim — the tool does not re-marshal operator JSON.
- Every request (including probes and transport failures) is recorded in a
  ring-buffer history capped at 100 entries, newest first, with the full
  request body and response. History entries replay into the workbench and
  export as curl via Go-side `BuildCurl` (shell-single-quote escaping; `-u`
  only for authenticated entries).
- The auth probe is side-effect-free: POST the create-client endpoint with
  `{}` — 400 means the Super Client authenticated (validation failed after
  auth), 401 means bad credentials. Nothing is ever created by the probe.
- The UI highlights a `client_secret` in a response with a shown-once warning
  and a copy button, and surfaces `meta.request_id` as a chip.

## Consequences

- The Super Client secret can reach the clipboard, but only on an explicit
  operator action (copy-as-curl); history itself never stores the secret,
  only the `authenticated` flag.
- History is in-memory only: restarting the app clears it. That is acceptable
  for a deployment-session tool and avoids persisting issued secrets to disk.
- The 100-entry cap bounds memory; long sessions lose the oldest entries.

## Evidence

- internal/logic/workbench.go::SendRequest — free-form request entry point, raw passthrough.
- internal/logic/workbench.go::historyCap — 100-entry ring buffer.
- internal/logic/workbench.go::GetHistory — newest-first history snapshot.
- internal/logic/workbench.go::BuildCurl — curl export with quoting and conditional `-u`.
- internal/logic/workbench.go::ProbeAuth — 400-vs-401 side-effect-free credential probe.
- internal/logic/workbench_test.go::TestSendRequestBasicAuthAndRawErrorPassthrough — 409 must not become a tool error.
- internal/logic/workbench_test.go::TestProbeAuthInterpretation — probe truth table.
- frontend/src/components/Workbench.tsx::Workbench — response inspector, shown-once secret warning.
- frontend/src/components/HistoryView.tsx::HistoryView — replay and copy-curl actions.