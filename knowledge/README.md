# Knowledge Base

This knowledge base is the project's memo to itself. It is self-hosted and
maintained by this repository (Armorial-MaintenanceView, the tester-style
service-credential workbench for Armorial-Core) and records internal design
decisions. It does **not** define or override outward behavior. Outward
behavior is specified by Armorial Contract
(https://github.com/CoreMatch/MC-Contract); if an entry here ever conflicts
with Armorial Contract, fix the entry, not the contract.

## Entries

| ID | Title | Status | Summary |
|----|-------|--------|---------|
| [0001](0001-tester-positioned-workbench-with-super-client-basic-auth.md) | Tester-Positioned Operator Workbench with Super Client Basic Auth | Accepted | A standalone Wails desktop console built like a tester, not a manager: raw endpoint workbench for the service-credential admin API, authenticated with Super Client HTTP Basic from config.yaml. |
| [0002](0002-raw-passthrough-replayable-history-and-curl-export.md) | Raw Passthrough, Replayable History, and Curl Export | Accepted | HTTP >= 400 is data, never a tool error; every request is recorded in a 100-entry replayable history with curl export; the auth probe is side-effect-free (400 vs 401). |
| [0003](0003-list-endpoint-gap-handoff-to-core-track.md) | LIST Endpoint Gap — Handoff to the Armorial-Core Track | Accepted | No read/list endpoint exists upstream; this frontend-only repo ships no roster and records the contract → Core → console handoff order for a future GET. |
| [0004](0004-yaml-config-with-backup-and-restore.md) | YAML Config with Backup and Restore | Accepted | config.yaml next to the binary; saves and restores write timestamped backups into config_history/; the Config view hosts health/auth probes. |

## Maintenance

- New entries take the next sequential number (`NNNN`, zero-padded, starting
  from 0001) and a kebab-case slug: `knowledge/NNNN-<slug>.md`.
- Entries describe the current state of the project only — never how things
  used to be. When the code changes, affected entries are updated, and
  content about removed code or retired behavior is deleted outright. The
  single exception is a change of design intent: "why it is this way now,
  unlike before" may be written when deleting it would make the current
  state incomprehensible.
- Every factual claim needs evidence that was actually checked in the current
  code (`file:line` and/or symbol anchors). Anything that cannot be verified
  is written as "not verified" — never invented.
- Entries are written in English.