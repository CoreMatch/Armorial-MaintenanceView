import { useState } from 'react';
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme,
} from '@mui/material';
import { Science, History as HistoryIcon, Settings } from '@mui/icons-material';

import { t } from './i18n';
import Workbench, { ReplayRequest } from './components/Workbench';
import HistoryView from './components/HistoryView';
import ConfigManager from './components/ConfigManager';

const drawerWidth = 220;

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#e94560' },
    background: { default: '#0f3460', paper: '#16213e' },
  },
});

export default function App() {
  const [selectedView, setSelectedView] = useState('workbench');
  const [replay, setReplay] = useState<ReplayRequest | null>(null);

  const menuItems = [
    { id: 'workbench', label: t().nav.workbench, icon: <Science /> },
    { id: 'history', label: t().nav.history, icon: <HistoryIcon /> },
    { id: 'config', label: t().nav.config, icon: <Settings /> },
  ];

  const replayIntoWorkbench = (req: ReplayRequest) => {
    setReplay(req);
    setSelectedView('workbench');
  };

  const renderContent = () => {
    switch (selectedView) {
      case 'history':
        return <HistoryView onReplay={replayIntoWorkbench} />;
      case 'config':
        return <ConfigManager />;
      default:
        return <Workbench replay={replay} onReplayConsumed={() => setReplay(null)} />;
    }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <Box sx={{ display: 'flex' }}>
        <CssBaseline />
        <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
          <Toolbar>
            <Typography variant="h6" noWrap component="div">
              {t().app.title}
            </Typography>
          </Toolbar>
        </AppBar>
        <Drawer
          variant="permanent"
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
          }}
        >
          <Toolbar />
          <Box sx={{ overflow: 'auto' }}>
            <List>
              {menuItems.map((item) => (
                <ListItem key={item.id} disablePadding>
                  <ListItemButton
                    selected={selectedView === item.id}
                    onClick={() => setSelectedView(item.id)}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        </Drawer>
        <Box component="main" sx={{ flexGrow: 1, p: 3, minWidth: 0 }}>
          <Toolbar />
          {renderContent()}
        </Box>
      </Box>
    </ThemeProvider>
  );
}