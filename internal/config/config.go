package config

import (
	"os"

	"Armorial-Maintenance/internal/models"
	"github.com/goccy/go-yaml"
)

const (
	DefaultUpstreamURL   = "http://127.0.0.1:2778"
	DefaultSuperClientID = "hrpauth-internal-super"
)

// LoadConfig reads config.yaml, falling back to defaults when the file is
// missing so a fresh binary still starts.
func LoadConfig(path string) (*models.Config, error) {
	cfg := &models.Config{
		UpstreamURL:   DefaultUpstreamURL,
		SuperClientID: DefaultSuperClientID,
	}

	data, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			return cfg, nil
		}
		return nil, err
	}

	if err := yaml.Unmarshal(data, cfg); err != nil {
		return nil, err
	}

	return cfg, nil
}