import { Fragment, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Refresh, DeleteSweep, Replay as ReplayIcon, ContentCopy } from '@mui/icons-material';

import { BuildCurl, ClearHistory, GetHistory } from '../../wailsjs/go/main/App';
import { models } from '../../wailsjs/go/models';
import { t } from '../i18n';
import { copyText, monoSx, prettyBody, statusColor } from '../format';
import type { ReplayRequest } from './Workbench';

interface Props {
  onReplay: (req: ReplayRequest) => void;
}

export default function HistoryView({ onReplay }: Props) {
  const [entries, setEntries] = useState<models.HistoryEntry[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => GetHistory().then(setEntries);
  useEffect(() => {
    load();
  }, []);

  const clear = async () => {
    if (!window.confirm(t().history.clearConfirm)) return;
    await ClearHistory();
    setExpanded(null);
    load();
  };

  const copyCurl = async (id: number) => {
    try {
      const curl = await BuildCurl(id);
      setNotice((await copyText(curl)) ? t().history.copied : t().history.copyFailed);
    } catch {
      setNotice(t().history.copyFailed);
    }
  };

  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 1, alignItems: 'center' }}>
        <Typography variant="h5">{t().history.title}</Typography>
        <Button size="small" startIcon={<Refresh />} onClick={load}>
          {t().history.refresh}
        </Button>
        <Button size="small" color="error" startIcon={<DeleteSweep />} onClick={clear}>
          {t().history.clear}
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t().history.subtitle}
      </Typography>

      {notice && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      <Paper>
        {entries.length === 0 ? (
          <Typography sx={{ p: 2 }} color="text.secondary">
            {t().history.empty}
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>{t().history.time}</TableCell>
                <TableCell>{t().history.method}</TableCell>
                <TableCell>{t().history.path}</TableCell>
                <TableCell>{t().history.status}</TableCell>
                <TableCell>{t().history.duration}</TableCell>
                <TableCell>{t().history.auth}</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((e) => (
                <Fragment key={e.id}>
                  <TableRow
                    hover
                    onClick={() => setExpanded(expanded === e.id ? null : e.id)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>{e.id}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {new Date(e.timestamp).toLocaleTimeString()}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" variant="outlined" label={e.method} />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
                      {e.path}
                    </TableCell>
                    <TableCell>
                      {e.response.error ? (
                        <Chip size="small" color="error" label="ERR" />
                      ) : (
                        <Chip size="small" color={statusColor(e.response.status)} label={e.response.status} />
                      )}
                    </TableCell>
                    <TableCell>{e.response.duration_ms}</TableCell>
                    <TableCell>{e.authenticated ? 'Basic' : '—'}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Button
                        size="small"
                        startIcon={<ReplayIcon />}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onReplay({ method: e.method, path: e.path, body: e.request_body });
                        }}
                      >
                        {t().history.replay}
                      </Button>
                      <Button
                        size="small"
                        startIcon={<ContentCopy />}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          copyCurl(e.id);
                        }}
                      >
                        {t().history.copyCurl}
                      </Button>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={8} sx={{ p: 0, borderBottom: expanded === e.id ? undefined : 'none' }}>
                      <Collapse in={expanded === e.id} unmountOnExit>
                        <Box sx={{ p: 2 }}>
                          <Typography variant="subtitle2">{t().history.requestBody}</Typography>
                          <Box component="pre" sx={{ ...monoSx, mb: 2 }}>
                            {e.request_body ? prettyBody(e.request_body) : t().history.none}
                          </Box>
                          <Typography variant="subtitle2">{t().history.responseHeaders}</Typography>
                          <Box component="pre" sx={{ ...monoSx, mb: 2 }}>
                            {e.response.error
                              ? e.response.error
                              : Object.entries(e.response.headers ?? {})
                                  .map(([k, v]) => `${k}: ${v}`)
                                  .join('\n') || t().history.none}
                          </Box>
                          <Typography variant="subtitle2">{t().history.responseBody}</Typography>
                          <Box component="pre" sx={{ ...monoSx, maxHeight: 300, overflow: 'auto' }}>
                            {e.response.body ? prettyBody(e.response.body) : t().history.none}
                          </Box>
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}