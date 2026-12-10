import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Send as SendIcon, ContentCopy } from '@mui/icons-material';

import { BuildCurl, GetHistory, GetTemplates, SendRequest } from '../../wailsjs/go/main/App';
import { models } from '../../wailsjs/go/models';
import { t } from '../i18n';
import { copyText, monoSx, prettyBody, statusColor } from '../format';

export interface ReplayRequest {
  method: string;
  path: string;
  body: string;
}

interface Props {
  replay: ReplayRequest | null;
  onReplayConsumed: () => void;
}

const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

export default function Workbench({ replay, onReplayConsumed }: Props) {
  const [templates, setTemplates] = useState<models.EndpointTemplate[]>([]);
  const [templateID, setTemplateID] = useState('');
  const [method, setMethod] = useState('POST');
  const [path, setPath] = useState('');
  const [body, setBody] = useState('');
  const [resp, setResp] = useState<models.RawResponse | null>(null);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState('body');
  const [pretty, setPretty] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    GetTemplates().then(setTemplates);
  }, []);

  useEffect(() => {
    if (replay) {
      setMethod(replay.method);
      setPath(replay.path);
      setBody(replay.body);
      setTemplateID('');
      setResp(null);
      onReplayConsumed();
    }
  }, [replay, onReplayConsumed]);

  const applyTemplate = (id: string) => {
    setTemplateID(id);
    const tpl = templates.find((x) => x.id === id);
    if (tpl) {
      setMethod(tpl.method);
      setPath(tpl.path);
      setBody(tpl.body);
      setResp(null);
    }
  };

  const send = async () => {
    setSending(true);
    setNotice(null);
    try {
      setResp(await SendRequest(method, path, body));
    } finally {
      setSending(false);
    }
  };

  const parsed = useMemo(() => {
    if (!resp || !resp.body) return null;
    try {
      return JSON.parse(resp.body);
    } catch {
      return null;
    }
  }, [resp]);

  const requestId: string | undefined = parsed?.meta?.request_id;
  const shownOnceSecret: string | undefined =
    parsed?.data?.client_secret ?? parsed?.client_secret;
  const selectedTemplate = templates.find((x) => x.id === templateID);
  const bodyIsJson = body.trim() === '' || parsedBodyOk(body);

  const flash = (ok: boolean, okMsg: string, failMsg: string) =>
    setNotice(ok ? okMsg : failMsg);

  const copyCurl = async () => {
    const hist = await GetHistory();
    if (hist.length === 0) return;
    try {
      const curl = await BuildCurl(hist[0].id);
      flash(await copyText(curl), t().workbench.copied, t().workbench.copyFailed);
    } catch {
      setNotice(t().workbench.curlFailed);
    }
  };

  return (
    <Box>
      <Typography variant="h5">{t().workbench.title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t().workbench.subtitle}
      </Typography>

      {notice && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <FormControl size="small" sx={{ maxWidth: 420 }}>
            <InputLabel>{t().workbench.template}</InputLabel>
            <Select
              value={templateID}
              label={t().workbench.template}
              onChange={(e) => applyTemplate(e.target.value)}
            >
              <MenuItem value="">{t().workbench.templateNone}</MenuItem>
              {templates.map((tpl) => (
                <MenuItem key={tpl.id} value={tpl.id}>
                  {tpl.method} — {tpl.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {selectedTemplate && (
            <Typography variant="caption" color="text.secondary">
              {selectedTemplate.description}
            </Typography>
          )}

          <Stack direction="row" spacing={2}>
            <FormControl size="small" sx={{ width: 130 }}>
              <InputLabel>{t().workbench.method}</InputLabel>
              <Select
                value={method}
                label={t().workbench.method}
                onChange={(e) => setMethod(e.target.value)}
              >
                {METHODS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              size="small"
              fullWidth
              label={t().workbench.path}
              value={path}
              onChange={(e) => setPath(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: 'monospace' } } }}
            />
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={send}
              disabled={sending || path === ''}
              sx={{ whiteSpace: 'nowrap' }}
            >
              {sending ? t().workbench.sending : t().workbench.send}
            </Button>
          </Stack>

          <TextField
            label={t().workbench.body}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            multiline
            minRows={6}
            maxRows={16}
            slotProps={{ input: { sx: { fontFamily: 'monospace', fontSize: 13 } } }}
            helperText={bodyIsJson ? undefined : t().workbench.invalidJsonHint}
          />
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          {t().workbench.response}
        </Typography>
        {!resp ? (
          <Typography variant="body2" color="text.secondary">
            {t().workbench.noResponse}
          </Typography>
        ) : (
          <Box>
            <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              {resp.error ? (
                <Chip color="error" label={`${t().workbench.transportError}: ${resp.error}`} />
              ) : (
                <Chip color={statusColor(resp.status)} label={`${t().workbench.status} ${resp.status}`} />
              )}
              <Chip variant="outlined" label={`${t().workbench.duration}: ${resp.duration_ms} ms`} />
              {requestId && (
                <Chip variant="outlined" label={`${t().workbench.requestId}: ${requestId}`} />
              )}
              <Button size="small" startIcon={<ContentCopy />} onClick={copyCurl}>
                {t().workbench.copyCurl}
              </Button>
            </Stack>

            {shownOnceSecret && (
              <Alert
                severity="warning"
                sx={{ mb: 1 }}
                action={
                  <Button
                    size="small"
                    onClick={async () =>
                      flash(
                        await copyText(shownOnceSecret),
                        t().workbench.copied,
                        t().workbench.copyFailed,
                      )
                    }
                  >
                    {t().workbench.copySecret}
                  </Button>
                }
              >
                {t().workbench.secretWarning}
              </Alert>
            )}

            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 1 }}>
              <Tab value="body" label={t().workbench.responseBody} />
              <Tab value="headers" label={t().workbench.responseHeaders} />
            </Tabs>

            {tab === 'body' && (
              <Box>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={pretty ? 'pretty' : 'raw'}
                  onChange={(_, v) => v && setPretty(v === 'pretty')}
                  sx={{ mb: 1 }}
                >
                  <ToggleButton value="pretty">{t().workbench.pretty}</ToggleButton>
                  <ToggleButton value="raw">{t().workbench.raw}</ToggleButton>
                </ToggleButtonGroup>
                <Box component="pre" sx={{ ...monoSx, maxHeight: 420, overflow: 'auto' }}>
                  {pretty ? prettyBody(resp.body) : resp.body}
                </Box>
              </Box>
            )}
            {tab === 'headers' && (
              <Box component="pre" sx={{ ...monoSx, maxHeight: 420, overflow: 'auto' }}>
                {Object.entries(resp.headers ?? {})
                  .map(([k, v]) => `${k}: ${v}`)
                  .join('\n')}
              </Box>
            )}
          </Box>
        )}
      </Paper>
    </Box>
  );
}

function parsedBodyOk(body: string): boolean {
  try {
    JSON.parse(body);
    return true;
  } catch {
    return false;
  }
}