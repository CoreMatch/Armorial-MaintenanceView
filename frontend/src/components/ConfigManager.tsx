import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle, Error as ErrorIcon } from '@mui/icons-material';

import {
  GetConfig,
  GetConfigHistory,
  ProbeAuth,
  ProbeHealth,
  RestoreConfig,
  SaveConfig,
} from '../../wailsjs/go/main/App';
import { models } from '../../wailsjs/go/models';
import { t } from '../i18n';
import { monoSx } from '../format';

export default function ConfigManager() {
  const [cfg, setCfg] = useState<models.Config>(new models.Config());
  const [backups, setBackups] = useState<models.ConfigHistoryItem[]>([]);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [health, setHealth] = useState<models.ProbeResult | null>(null);
  const [auth, setAuth] = useState<models.ProbeResult | null>(null);
  const [probing, setProbing] = useState(false);

  const loadBackups = () => GetConfigHistory().then(setBackups);
  useEffect(() => {
    GetConfig().then((c) => c && setCfg(c));
    loadBackups();
  }, []);

  const save = async () => {
    try {
      await SaveConfig(cfg);
      setNotice({ ok: true, text: t().config.saved });
      loadBackups();
    } catch (e) {
      setNotice({ ok: false, text: `${t().config.saveFailed}: ${e}` });
    }
  };

  const restore = async (filename: string) => {
    try {
      await RestoreConfig(filename);
      const c = await GetConfig();
      if (c) setCfg(c);
      setNotice({ ok: true, text: t().config.restored });
      loadBackups();
    } catch (e) {
      setNotice({ ok: false, text: `${t().config.restoreFailed}: ${e}` });
    }
  };

  const probe = async (kind: 'health' | 'auth') => {
    setProbing(true);
    try {
      const res = kind === 'health' ? await ProbeHealth() : await ProbeAuth();
      if (kind === 'health') setHealth(res);
      else setAuth(res);
    } finally {
      setProbing(false);
    }
  };

  const probeResult = (res: models.ProbeResult | null) =>
    res && (
      <Alert severity={res.ok ? 'success' : 'error'} icon={res.ok ? <CheckCircle /> : <ErrorIcon />} sx={{ mt: 1 }}>
        <Typography variant="body2">{res.message}</Typography>
        {res.body && (
          <Box component="pre" sx={{ ...monoSx, mt: 1, maxHeight: 160, overflow: 'auto' }}>
            {res.body}
          </Box>
        )}
      </Alert>
    );

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        {t().config.title}
      </Typography>

      {notice && (
        <Alert severity={notice.ok ? 'success' : 'error'} sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <TextField
            size="small"
            label={t().config.upstreamUrl}
            value={cfg.upstream_url ?? ''}
            onChange={(e) => setCfg({ ...cfg, upstream_url: e.target.value })}
            slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
          />
          <TextField
            size="small"
            label={t().config.superClientId}
            value={cfg.super_client_id ?? ''}
            onChange={(e) => setCfg({ ...cfg, super_client_id: e.target.value })}
            slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
          />
          <TextField
            size="small"
            type="password"
            label={t().config.superClientSecret}
            value={cfg.super_client_secret ?? ''}
            onChange={(e) => setCfg({ ...cfg, super_client_secret: e.target.value })}
          />
          <Box>
            <Button variant="contained" onClick={save}>
              {t().config.save}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          {t().config.probes}
        </Typography>
        <Stack direction="row" spacing={2}>
          <Button variant="outlined" disabled={probing} onClick={() => probe('health')}>
            {t().config.probeHealth}
          </Button>
          <Button variant="outlined" disabled={probing} onClick={() => probe('auth')}>
            {t().config.probeAuth}
          </Button>
          {probing && <Chip size="small" label={t().config.probing} />}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          {t().config.probeHealthHint} {t().config.probeAuthHint}
        </Typography>
        {probeResult(health)}
        {probeResult(auth)}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          {t().config.historyTitle}
        </Typography>
        {backups.length === 0 ? (
          <Typography color="text.secondary">{t().config.noBackups}</Typography>
        ) : (
          <List dense>
            {backups.map((b, i) => (
              <Box key={b.filename}>
                {i > 0 && <Divider />}
                <ListItem
                  secondaryAction={
                    <Button size="small" onClick={() => restore(b.filename)}>
                      {t().config.restore}
                    </Button>
                  }
                >
                  <ListItemText
                    primary={`${t().config.version}: ${b.version}`}
                    secondary={b.filename}
                  />
                </ListItem>
              </Box>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
}