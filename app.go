package main

import (
	"context"
	"fmt"
	"log"

	"Armorial-Maintenance/internal/config"
	"Armorial-Maintenance/internal/logic"
	"Armorial-Maintenance/internal/models"
)

// App is the single Wails-bound surface: a tester workbench, not a manager.
type App struct {
	ctx context.Context
	svc *logic.WorkbenchService
	cfg *models.Config
}

func NewApp() *App {
	cfg, err := config.LoadConfig("config.yaml")
	if err != nil {
		log.Printf("Warning: Failed to load config: %v", err)
	}
	return &App{
		svc: logic.NewWorkbenchService(cfg),
		cfg: cfg,
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// GetConfig returns the current config (secret included verbatim; the UI
// masks the input field only).
func (a *App) GetConfig() *models.Config {
	return a.cfg
}

// SaveConfig persists config.yaml with a backup of the previous version.
func (a *App) SaveConfig(cfg models.Config) error {
	if err := a.svc.SaveConfig(a.ctx, cfg); err != nil {
		return err
	}
	a.cfg = a.svc.GetConfig()
	return nil
}

// GetConfigHistory lists config backups, newest first.
func (a *App) GetConfigHistory() ([]models.ConfigHistoryItem, error) {
	return a.svc.GetConfigHistory(a.ctx)
}

// RestoreConfig restores a config backup by filename.
func (a *App) RestoreConfig(filename string) error {
	if err := a.svc.RestoreConfig(a.ctx, filename); err != nil {
		return err
	}
	a.cfg = a.svc.GetConfig()
	return nil
}

// GetTemplates returns the endpoint templates mirroring the contract.
func (a *App) GetTemplates() []models.EndpointTemplate {
	return a.svc.GetTemplates()
}

// SendRequest fires a free-form request; HTTP >= 400 comes back as raw data.
func (a *App) SendRequest(method, path, rawBody string) models.RawResponse {
	return a.svc.SendRequest(a.ctx, method, path, rawBody)
}

// ProbeHealth checks /health without credentials.
func (a *App) ProbeHealth() models.ProbeResult {
	return a.svc.ProbeHealth(a.ctx)
}

// ProbeAuth verifies Super Client credentials side-effect-free (400 vs 401).
func (a *App) ProbeAuth() models.ProbeResult {
	return a.svc.ProbeAuth(a.ctx)
}

// GetHistory returns the request history, newest first.
func (a *App) GetHistory() []models.HistoryEntry {
	return a.svc.GetHistory()
}

// ClearHistory drops the request history.
func (a *App) ClearHistory() {
	a.svc.ClearHistory()
}

// BuildCurl renders a history entry as a curl command (explicit operator action).
func (a *App) BuildCurl(entryID int64) (string, error) {
	if a.svc == nil {
		return "", fmt.Errorf("service not initialized")
	}
	return a.svc.BuildCurl(entryID)
}