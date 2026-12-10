package models

import "time"

// Config is the operator-editable YAML config stored next to the binary.
type Config struct {
	UpstreamURL       string `yaml:"upstream_url" json:"upstream_url"`
	SuperClientID     string `yaml:"super_client_id" json:"super_client_id"`
	SuperClientSecret string `yaml:"super_client_secret" json:"super_client_secret"`
}

// ConfigHistoryItem is one backed-up config.yaml version.
type ConfigHistoryItem struct {
	Version   string    `json:"version"`
	Timestamp time.Time `json:"timestamp"`
	Filename  string    `json:"filename"`
}

// EndpointTemplate is a pre-filled workbench request mirroring one contract
// endpoint. Path parameters appear as {client_id} / {credential_id}
// placeholders the operator replaces inline.
type EndpointTemplate struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Method      string `json:"method"`
	Path        string `json:"path"`
	Body        string `json:"body"`
	Description string `json:"description"`
}

// RawResponse is the uninterpreted upstream response. HTTP >= 400 is NOT an
// error here: the operator wants the raw status, headers and body.
type RawResponse struct {
	Status     int               `json:"status"`
	Headers    map[string]string `json:"headers"`
	Body       string            `json:"body"`
	DurationMs int64             `json:"duration_ms"`
	Error      string            `json:"error"`
}

// HistoryEntry is one recorded request/response pair (replayable).
type HistoryEntry struct {
	ID            int64       `json:"id"`
	Timestamp     time.Time   `json:"timestamp"`
	Method        string      `json:"method"`
	Path          string      `json:"path"`
	RequestBody   string      `json:"request_body"`
	Authenticated bool        `json:"authenticated"`
	Response      RawResponse `json:"response"`
}

// ProbeResult is the interpreted outcome of a health/auth probe.
type ProbeResult struct {
	OK      bool   `json:"ok"`
	Status  int    `json:"status"`
	Body    string `json:"body"`
	Message string `json:"message"`
	Error   string `json:"error"`
}