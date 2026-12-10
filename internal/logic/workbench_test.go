package logic

import (
	"context"
	"encoding/base64"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"Armorial-Maintenance/internal/models"
)

func newTestService(upstream string) *WorkbenchService {
	return NewWorkbenchService(&models.Config{
		UpstreamURL:       upstream,
		SuperClientID:     "super-id",
		SuperClientSecret: "super-secret",
	})
}

func TestSendRequestBasicAuthAndRawErrorPassthrough(t *testing.T) {
	body409 := `{"success":false,"code":409,"error":"oauth_client_conflict","meta":{"request_id":"req-1"}}`
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		wantAuth := "Basic " + base64.StdEncoding.EncodeToString([]byte("super-id:super-secret"))
		if got := r.Header.Get("Authorization"); got != wantAuth {
			t.Errorf("Authorization = %q, want %q", got, wantAuth)
		}
		if r.Method != http.MethodPost || r.URL.Path != "/internal/oauth/clients" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
		}
		if got := r.Header.Get("Content-Type"); got != "application/json" {
			t.Errorf("Content-Type = %q", got)
		}
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusConflict)
		fmt.Fprint(w, body409)
	}))
	defer srv.Close()

	s := newTestService(srv.URL)
	raw := s.SendRequest(context.Background(), "POST", "/internal/oauth/clients", `{"client_id":"x"}`)
	if raw.Error != "" {
		t.Fatalf("HTTP 409 must not be a tool error, got %q", raw.Error)
	}
	if raw.Status != http.StatusConflict || raw.Body != body409 {
		t.Fatalf("raw response not passed through verbatim: %+v", raw)
	}
	if raw.Headers["Cache-Control"] != "no-store" {
		t.Fatalf("response headers missing: %+v", raw.Headers)
	}
	hist := s.GetHistory()
	if len(hist) != 1 || hist[0].Response.Status != http.StatusConflict || !hist[0].Authenticated {
		t.Fatalf("history not recorded correctly: %+v", hist)
	}
}

func TestSendRequestTransportError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))
	url := srv.URL
	srv.Close()

	s := newTestService(url)
	raw := s.SendRequest(context.Background(), "GET", "/health", "")
	if raw.Error == "" || raw.Status != 0 {
		t.Fatalf("transport failure must populate Error, got %+v", raw)
	}
	if len(s.GetHistory()) != 1 {
		t.Fatal("failed request must still be recorded")
	}
}

func TestSendRequestValidation(t *testing.T) {
	s := newTestService("http://127.0.0.1:1")
	if raw := s.SendRequest(context.Background(), "GET", "no-leading-slash", ""); raw.Error == "" {
		t.Fatal("path without leading slash must be rejected")
	}
	if raw := s.SendRequest(context.Background(), "", "/health", ""); raw.Error == "" {
		t.Fatal("empty method must be rejected")
	}
}

func TestProbeAuthInterpretation(t *testing.T) {
	for _, tc := range []struct {
		status int
		wantOK bool
	}{
		{http.StatusBadRequest, true},
		{http.StatusUnauthorized, false},
		{http.StatusInternalServerError, false},
	} {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method != http.MethodPost || r.URL.Path != "/internal/oauth/clients" {
				t.Errorf("probe must POST the create-client endpoint, got %s %s", r.Method, r.URL.Path)
			}
			w.WriteHeader(tc.status)
		}))
		s := newTestService(srv.URL)
		res := s.ProbeAuth(context.Background())
		if res.OK != tc.wantOK || res.Status != tc.status {
			t.Errorf("status %d: got OK=%v status=%d, want OK=%v", tc.status, res.OK, res.Status, tc.wantOK)
		}
		srv.Close()
	}
}

func TestProbeHealthSendsNoCredentials(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if got := r.Header.Get("Authorization"); got != "" {
			t.Errorf("health probe must be unauthenticated, got %q", got)
		}
		if r.URL.Path != "/health" {
			t.Errorf("path = %q", r.URL.Path)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	s := newTestService(srv.URL)
	res := s.ProbeHealth(context.Background())
	if !res.OK || res.Status != http.StatusOK {
		t.Fatalf("health probe failed: %+v", res)
	}
	if s.GetHistory()[0].Authenticated {
		t.Fatal("health history entry must be marked unauthenticated")
	}
}

func TestHistoryCapNewestFirstAndClear(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	s := newTestService(srv.URL)
	for i := 0; i < historyCap+5; i++ {
		s.SendRequest(context.Background(), "GET", fmt.Sprintf("/health?i=%d", i), "")
	}
	hist := s.GetHistory()
	if len(hist) != historyCap {
		t.Fatalf("history len = %d, want cap %d", len(hist), historyCap)
	}
	if hist[0].ID <= hist[len(hist)-1].ID {
		t.Fatal("history must be newest first")
	}
	if !strings.Contains(hist[0].Path, fmt.Sprintf("i=%d", historyCap+4)) {
		t.Fatalf("newest entry lost: %+v", hist[0])
	}
	s.ClearHistory()
	if len(s.GetHistory()) != 0 {
		t.Fatal("ClearHistory must empty the history")
	}
}

func TestBuildCurl(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusCreated)
	}))
	defer srv.Close()

	s := newTestService(srv.URL)
	s.SendRequest(context.Background(), "POST", "/internal/oauth/clients", `{"client_id":"it's"}`)
	entry := s.GetHistory()[0]
	curl, err := s.BuildCurl(entry.ID)
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{
		"curl -i -sS -X POST",
		srv.URL + "/internal/oauth/clients",
		"-u 'super-id:super-secret'",
		`--data-raw '{"client_id":"it'\''s"}'`,
	} {
		if !strings.Contains(curl, want) {
			t.Errorf("curl missing %q\ngot: %s", want, curl)
		}
	}
	if _, err := s.BuildCurl(9999); err == nil {
		t.Fatal("unknown entry must error")
	}
}

func TestGetTemplatesMirrorContractSurface(t *testing.T) {
	s := newTestService("http://127.0.0.1:1")
	want := map[string]string{
		"POST /internal/oauth/clients":                                   "create-client",
		"PUT /internal/oauth/clients/{client_id}/scopes":                 "replace-scopes",
		"POST /internal/oauth/clients/{client_id}/credentials":           "rotate-credential",
		"DELETE /internal/oauth/clients/{client_id}/credentials/{credential_id}": "retire-credential",
		"GET /health": "health",
	}
	got := map[string]bool{}
	for _, tpl := range s.GetTemplates() {
		got[tpl.Method+" "+tpl.Path] = true
	}
	for key := range want {
		if !got[key] {
			t.Errorf("template surface missing %q", key)
		}
	}
	if len(got) != len(want) {
		t.Errorf("template surface has %d entries, want %d", len(got), len(want))
	}
}

func TestConfigSaveBackupAndRestore(t *testing.T) {
	t.Chdir(t.TempDir())

	initial := "upstream_url: http://old:2778\nsuper_client_id: old-id\nsuper_client_secret: old-secret\n"
	if err := os.WriteFile("config.yaml", []byte(initial), 0644); err != nil {
		t.Fatal(err)
	}
	s := newTestService("http://old:2778")

	newCfg := models.Config{UpstreamURL: "http://new:2778", SuperClientID: "new-id", SuperClientSecret: "new-secret"}
	if err := s.SaveConfig(context.Background(), newCfg); err != nil {
		t.Fatal(err)
	}
	if s.GetConfig().UpstreamURL != "http://new:2778" {
		t.Fatal("in-memory config not updated")
	}

	hist, err := s.GetConfigHistory(context.Background())
	if err != nil || len(hist) != 1 {
		t.Fatalf("backup history = %+v, err = %v", hist, err)
	}
	backup, err := os.ReadFile(filepath.Join("config_history", hist[0].Filename))
	if err != nil || string(backup) != initial {
		t.Fatalf("backup content mismatch: %q, err %v", backup, err)
	}

	if err := s.RestoreConfig(context.Background(), hist[0].Filename); err != nil {
		t.Fatal(err)
	}
	if s.GetConfig().UpstreamURL != "http://old:2778" {
		t.Fatal("restore did not update in-memory config")
	}
	restored, _ := os.ReadFile("config.yaml")
	if string(restored) != initial {
		t.Fatalf("restored file mismatch: %q", restored)
	}
	hist, _ = s.GetConfigHistory(context.Background())
	if len(hist) != 2 {
		t.Fatalf("restore must back up the current config too, got %d entries", len(hist))
	}

	if err := s.RestoreConfig(context.Background(), "../evil.yaml"); err == nil {
		t.Fatal("path traversal filename must be rejected")
	}
}