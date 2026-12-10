package logic

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"Armorial-Maintenance/internal/models"
	"github.com/goccy/go-yaml"
)

// WorkbenchService is a tester-style HTTP workbench against the Armorial-Core
// service-credential admin API. It never interprets HTTP >= 400 as a tool
// error: the raw response is the product. Every request is recorded in a
// replayable ring-buffer history.
type WorkbenchService struct {
	cfg        *models.Config
	httpClient *http.Client

	mu      sync.Mutex
	history []models.HistoryEntry
	nextID  int64
}

// historyCap is the maximum number of recorded request/response pairs.
const historyCap = 100

func NewWorkbenchService(cfg *models.Config) *WorkbenchService {
	return &WorkbenchService{
		cfg: cfg,
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// GetConfig returns the live config.
func (s *WorkbenchService) GetConfig() *models.Config {
	return s.cfg
}

// GetTemplates returns one pre-filled request per contract endpoint. The
// literal and fmt.Sprintf paths below are the surface the MC-Contract
// consumer-URL checker extracts; keep them in sync with the contract.
func (s *WorkbenchService) GetTemplates() []models.EndpointTemplate {
	clientID := "{client_id}"
	credentialID := "{credential_id}"
	return []models.EndpointTemplate{
		{
			ID:     "create-client",
			Name:   "Create service client",
			Method: http.MethodPost,
			Path:   "/internal/oauth/clients",
			Body: `{
  "client_id": "my-service",
  "credential_id": "cred-1",
  "scopes": ["example:read"]
}`,
			Description: "201 returns client_secret ONCE. Repeated creation is 409, never a rotation.",
		},
		{
			ID:     "replace-scopes",
			Name:   "Replace scope grant",
			Method: http.MethodPut,
			Path:   fmt.Sprintf("/internal/oauth/clients/%s/scopes", clientID),
			Body: `{
  "scopes": ["example:read"]
}`,
			Description: "Scope removal revokes the client's existing service tokens in the same transaction.",
		},
		{
			ID:     "rotate-credential",
			Name:   "Issue replacement credential",
			Method: http.MethodPost,
			Path:   fmt.Sprintf("/internal/oauth/clients/%s/credentials", clientID),
			Body: `{
  "credential_id": "cred-2"
}`,
			Description: "Old credentials stay valid until explicitly retired. New secret shown ONCE.",
		},
		{
			ID:          "retire-credential",
			Name:        "Retire credential",
			Method:      http.MethodDelete,
			Path:        fmt.Sprintf("/internal/oauth/clients/%s/credentials/%s", clientID, credentialID),
			Body:        "",
			Description: "Idempotent; revokes that credential's tokens atomically. \"legacy\" is allowed.",
		},
		{
			ID:          "health",
			Name:        "Health probe",
			Method:      http.MethodGet,
			Path:        "/health",
			Body:        "",
			Description: "Level-0 liveness endpoint, no authentication.",
		},
	}
}

// SendRequest fires a free-form request at the configured upstream with
// Super Client HTTP Basic auth. The body is sent verbatim. HTTP error
// statuses are returned as data, never as a Go error; only transport
// failures populate RawResponse.Error.
func (s *WorkbenchService) SendRequest(ctx context.Context, method, path, rawBody string) models.RawResponse {
	method = strings.ToUpper(strings.TrimSpace(method))
	if method == "" || strings.ContainsAny(method, " \t") {
		return models.RawResponse{Error: "invalid HTTP method"}
	}
	if !strings.HasPrefix(path, "/") {
		return models.RawResponse{Error: "path must start with /"}
	}
	return s.doRaw(ctx, method, path, rawBody, true)
}

// doRaw performs the request, records history and returns the raw response.
func (s *WorkbenchService) doRaw(ctx context.Context, method, path, rawBody string, auth bool) models.RawResponse {
	if s.cfg == nil || strings.TrimSpace(s.cfg.UpstreamURL) == "" {
		return models.RawResponse{Error: "upstream_url is not configured"}
	}
	url := strings.TrimSuffix(s.cfg.UpstreamURL, "/") + path

	var bodyReader io.Reader
	if rawBody != "" {
		bodyReader = strings.NewReader(rawBody)
	}
	req, err := http.NewRequestWithContext(ctx, method, url, bodyReader)
	if err != nil {
		return models.RawResponse{Error: err.Error()}
	}
	if rawBody != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if auth {
		req.SetBasicAuth(s.cfg.SuperClientID, s.cfg.SuperClientSecret)
	}

	start := time.Now()
	resp, err := s.httpClient.Do(req)
	if err != nil {
		raw := models.RawResponse{Error: err.Error(), DurationMs: time.Since(start).Milliseconds()}
		s.record(method, path, rawBody, auth, raw)
		return raw
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	raw := models.RawResponse{
		Status:     resp.StatusCode,
		Headers:    map[string]string{},
		Body:       string(respBody),
		DurationMs: time.Since(start).Milliseconds(),
	}
	if err != nil {
		raw.Error = "reading response body: " + err.Error()
	}
	for k, v := range resp.Header {
		raw.Headers[k] = strings.Join(v, ", ")
	}
	s.record(method, path, rawBody, auth, raw)
	return raw
}

func (s *WorkbenchService) record(method, path, rawBody string, auth bool, raw models.RawResponse) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.nextID++
	s.history = append(s.history, models.HistoryEntry{
		ID:            s.nextID,
		Timestamp:     time.Now(),
		Method:        method,
		Path:          path,
		RequestBody:   rawBody,
		Authenticated: auth,
		Response:      raw,
	})
	if len(s.history) > historyCap {
		s.history = s.history[len(s.history)-historyCap:]
	}
}

// GetHistory returns recorded requests, newest first.
func (s *WorkbenchService) GetHistory() []models.HistoryEntry {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]models.HistoryEntry, len(s.history))
	for i, e := range s.history {
		out[len(s.history)-1-i] = e
	}
	return out
}

// ClearHistory drops all recorded requests.
func (s *WorkbenchService) ClearHistory() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.history = nil
}

// BuildCurl renders a recorded request as a copy-pasteable curl command.
// The Super Client secret is included only for authenticated entries and
// only on this explicit operator action.
func (s *WorkbenchService) BuildCurl(entryID int64) (string, error) {
	s.mu.Lock()
	var entry *models.HistoryEntry
	for i := range s.history {
		if s.history[i].ID == entryID {
			entry = &s.history[i]
			break
		}
	}
	s.mu.Unlock()
	if entry == nil {
		return "", fmt.Errorf("history entry %d not found", entryID)
	}

	url := strings.TrimSuffix(s.cfg.UpstreamURL, "/") + entry.Path
	var b strings.Builder
	fmt.Fprintf(&b, "curl -i -sS -X %s %s", entry.Method, shellQuote(url))
	if entry.Authenticated {
		fmt.Fprintf(&b, " -u %s", shellQuote(s.cfg.SuperClientID+":"+s.cfg.SuperClientSecret))
	}
	if entry.RequestBody != "" {
		b.WriteString(" -H " + shellQuote("Content-Type: application/json"))
		fmt.Fprintf(&b, " --data-raw %s", shellQuote(entry.RequestBody))
	}
	return b.String(), nil
}

func shellQuote(v string) string {
	return "'" + strings.ReplaceAll(v, "'", `'\''`) + "'"
}

// ProbeHealth checks the level-0 liveness endpoint WITHOUT credentials,
// proving the upstream is reachable and the health route stays unauthenticated.
func (s *WorkbenchService) ProbeHealth(ctx context.Context) models.ProbeResult {
	raw := s.doRaw(ctx, http.MethodGet, "/health", "", false)
	return interpretProbe(raw, func(status int) (bool, string) {
		if status == http.StatusOK {
			return true, "Upstream reachable; /health returned 200 without credentials."
		}
		return false, fmt.Sprintf("Unexpected /health status %d (want 200).", status)
	})
}

// ProbeAuth verifies the configured Super Client credentials without side
// effects: an empty JSON body to the create-client endpoint must fail
// validation (400) AFTER authentication. 401 means the credentials are wrong.
func (s *WorkbenchService) ProbeAuth(ctx context.Context) models.ProbeResult {
	raw := s.doRaw(ctx, http.MethodPost, "/internal/oauth/clients", "{}", true)
	return interpretProbe(raw, func(status int) (bool, string) {
		switch status {
		case http.StatusBadRequest:
			return true, "Super Client credentials accepted (400 on empty body is the expected validation failure; nothing was created)."
		case http.StatusUnauthorized:
			return false, "Super Client rejected (401). Check super_client_id / super_client_secret against the upstream config."
		default:
			return false, fmt.Sprintf("Unexpected status %d for the auth probe (want 400, or 401 for bad credentials).", status)
		}
	})
}

func interpretProbe(raw models.RawResponse, judge func(int) (bool, string)) models.ProbeResult {
	res := models.ProbeResult{Status: raw.Status, Body: raw.Body, Error: raw.Error}
	if raw.Error != "" {
		res.Message = "Request failed: " + raw.Error
		return res
	}
	res.OK, res.Message = judge(raw.Status)
	return res
}

// SaveConfig writes config.yaml, backing up the previous file first.
func (s *WorkbenchService) SaveConfig(ctx context.Context, cfg models.Config) error {
	historyDir := "config_history"
	if err := os.MkdirAll(historyDir, 0755); err != nil {
		return err
	}

	configPath := "config.yaml"
	if _, err := os.Stat(configPath); err == nil {
		backupFilename := fmt.Sprintf("config_%s.yaml", time.Now().Format("20060102_150405"))
		if data, err := os.ReadFile(configPath); err == nil {
			_ = os.WriteFile(filepath.Join(historyDir, backupFilename), data, 0644)
		}
	}

	newData, err := yaml.Marshal(cfg)
	if err != nil {
		return err
	}
	if err := os.WriteFile(configPath, newData, 0644); err != nil {
		return err
	}
	s.cfg = &cfg
	return nil
}

// GetConfigHistory lists backed-up config versions, newest first.
func (s *WorkbenchService) GetConfigHistory(ctx context.Context) ([]models.ConfigHistoryItem, error) {
	files, err := os.ReadDir("config_history")
	if err != nil {
		if os.IsNotExist(err) {
			return []models.ConfigHistoryItem{}, nil
		}
		return nil, err
	}

	history := []models.ConfigHistoryItem{}
	for _, f := range files {
		if f.IsDir() || !strings.HasPrefix(f.Name(), "config_") || !strings.HasSuffix(f.Name(), ".yaml") {
			continue
		}
		info, err := f.Info()
		if err != nil {
			continue
		}
		history = append(history, models.ConfigHistoryItem{
			Version:   strings.TrimSuffix(strings.TrimPrefix(f.Name(), "config_"), ".yaml"),
			Timestamp: info.ModTime(),
			Filename:  f.Name(),
		})
	}
	sort.Slice(history, func(i, j int) bool {
		return history[i].Timestamp.After(history[j].Timestamp)
	})
	return history, nil
}

// RestoreConfig restores a backed-up version, backing up the current file first.
func (s *WorkbenchService) RestoreConfig(ctx context.Context, filename string) error {
	if filepath.Base(filename) != filename {
		return fmt.Errorf("invalid backup filename")
	}
	data, err := os.ReadFile(filepath.Join("config_history", filename))
	if err != nil {
		return err
	}

	configPath := "config.yaml"
	if currentData, _ := os.ReadFile(configPath); len(currentData) > 0 {
		currentBackup := fmt.Sprintf("config_before_restore_%s.yaml", time.Now().Format("20060102_150405"))
		_ = os.WriteFile(filepath.Join("config_history", currentBackup), currentData, 0644)
	}

	if err := os.WriteFile(configPath, data, 0644); err != nil {
		return err
	}
	var newCfg models.Config
	if err := yaml.Unmarshal(data, &newCfg); err == nil {
		s.cfg = &newCfg
	}
	return nil
}