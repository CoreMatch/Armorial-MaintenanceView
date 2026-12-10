# 0004. YAML config with backup and restore

## Status

Accepted (2026-12-10)

## Context

The console needs an upstream URL and Super Client credentials at runtime.
Following the sibling MatchCoreArena-MaintenanceView convention, config is a
plain `config.yaml` next to the binary so a deployer can edit it with any
text editor, and the UI can save/restore versions without a database.

## Decision

- `config.yaml` carries `upstream_url`, `super_client_id`,
  `super_client_secret`. Missing file → defaults (`http://127.0.0.1:2778`,
  `hrpauth-internal-super`, empty secret) so a fresh binary still starts.
- `SaveConfig` backs up the previous file to
  `config_history/config_<timestamp>.yaml` before writing; `RestoreConfig`
  backs up the current file (`config_before_restore_<timestamp>.yaml`) before
  restoring, rejects path-traversal filenames, and refreshes the in-memory
  config used by the request path.
- The Config view also hosts the health/auth probes so a deployer can verify
  upstream reachability and credentials immediately after editing.

## Consequences

- `config_history/` accumulates files containing the Super Client secret; it
  is gitignored and must be protected like `config.yaml` itself.
- Config paths are relative to the working directory, so the app should be
  launched from its install directory (same convention as the sibling
  console).

## Evidence

- internal/config/config.go::LoadConfig — defaults on missing file.
- internal/logic/workbench.go::SaveConfig — backup-before-write.
- internal/logic/workbench.go::GetConfigHistory — newest-first backup listing.
- internal/logic/workbench.go::RestoreConfig — backup-before-restore and filename validation.
- internal/logic/workbench_test.go::TestConfigSaveBackupAndRestore — round-trip and traversal rejection.
- frontend/src/components/ConfigManager.tsx::ConfigManager — config editor, probes, restore UI.
- .gitignore (field: config_history) — backups never committed.