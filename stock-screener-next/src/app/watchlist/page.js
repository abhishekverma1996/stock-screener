'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Button,
  TextField,
  Chip,
  Alert,
  AlertTitle,
  Stack,
  MenuItem,
} from '@mui/material';
import Link from 'next/link';
import SearchIcon from '@mui/icons-material/Search';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import TableChartIcon from '@mui/icons-material/TableChart';
import ArrowCircleUpIcon from '@mui/icons-material/ArrowCircleUp';
import ArrowCircleDownIcon from '@mui/icons-material/ArrowCircleDown';
import BoltIcon from '@mui/icons-material/Bolt';
import HomeIcon from '@mui/icons-material/Home';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import { getApiBaseUrl } from '@/lib/apiBaseUrl';
import {
  addGroup,
  ensureWatchlistState,
  loadWatchlistState,
  moveWatchlistItem,
  normalizeWatchlistSymbol,
  removeWatchlistItem,
  renameGroup,
  saveWatchlistState,
  upsertWatchlistItem,
} from '@/lib/watchlist';

function StageChip({ stage }) {
  const color = stage === 'Very Attractive' || stage === 'Attractive'
    ? 'success'
    : stage === 'Moderate'
    ? 'info'
    : stage === 'Risky'
    ? 'warning'
    : 'error';
  return <Chip label={stage || 'N/A'} color={color} size="small" sx={{ fontWeight: 600 }} />;
}

function SignalChip({ signal, type, status }) {
  if (status !== 'success') return <Chip label="Error" size="small" variant="outlined" />;
  const map = {
    bullish: { color: 'success', icon: <ArrowCircleUpIcon sx={{ fontSize: 16, mr: 0.5 }} /> },
    bearish: { color: 'error', icon: <ArrowCircleDownIcon sx={{ fontSize: 16, mr: 0.5 }} /> },
    fresh_bullish: { color: 'info', icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} /> },
    fresh_bearish: { color: 'warning', icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} /> },
  };
  const cfg = map[type] || { color: 'default', icon: null };
  return (
    <Chip
      label={signal || type || 'N/A'}
      color={cfg.color}
      size="small"
      icon={cfg.icon}
      sx={{ fontWeight: 600 }}
    />
  );
}

export default function WatchlistPage() {
  const [watchlistState, setWatchlistState] = useState(ensureWatchlistState());
  const [analysisMap, setAnalysisMap] = useState({});
  const [newSymbol, setNewSymbol] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('default');
  const [newGroupName, setNewGroupName] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const symbols = useMemo(
    () => watchlistState.items.map((item) => item.symbol),
    [watchlistState.items]
  );

  const groupedItems = useMemo(() => {
    const map = new Map();
    watchlistState.groups.forEach((group) => map.set(group.id, []));
    watchlistState.items.forEach((item) => {
      if (!map.has(item.groupId)) map.set(item.groupId, []);
      map.get(item.groupId).push(item);
    });
    return map;
  }, [watchlistState.groups, watchlistState.items]);

  const applyState = (nextState) => {
    const normalized = ensureWatchlistState(nextState);
    setWatchlistState(normalized);
    saveWatchlistState(normalized);
  };

  useEffect(() => {
    const loaded = loadWatchlistState();
    setWatchlistState(loaded);
    setSelectedGroupId(loaded.groups[0]?.id || 'default');
  }, []);

  useEffect(() => {
    if (!watchlistState.groups.some((group) => group.id === selectedGroupId)) {
      setSelectedGroupId(watchlistState.groups[0]?.id || 'default');
    }
  }, [watchlistState.groups, selectedGroupId]);

  const fetchAnalyze = async (sym) => {
    const url = `${getApiBaseUrl()}/api/analyze/${encodeURIComponent(sym)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch');
    return res.json();
  };

  const refreshAll = async () => {
    if (!symbols.length) return;
    setLoading(true);
    setError('');
    try {
      const results = await Promise.all(
        symbols.map(async (symbol) => {
          try {
            const data = await fetchAnalyze(symbol);
            return [symbol, data];
          } catch {
            return [symbol, { status: 'error', error: 'fetch failed' }];
          }
        })
      );
      setAnalysisMap(Object.fromEntries(results));
    } catch {
      setError('Failed to refresh watchlist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (symbols.length) refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols.join(',')]);

  const addSymbol = () => {
    const normalized = normalizeWatchlistSymbol(newSymbol, 'NSE');
    if (!normalized) return;

    const { nextState, action } = upsertWatchlistItem(watchlistState, normalized, selectedGroupId);
    applyState(nextState);
    setNewSymbol('');

    if (action === 'added') setFeedback(`${normalized} added to watchlist.`);
    if (action === 'moved') setFeedback(`${normalized} moved to selected group.`);
    if (action === 'exists') setFeedback(`${normalized} already present in this group.`);
  };

  const createGroup = () => {
    const nextState = addGroup(watchlistState, newGroupName);
    if (nextState.groups.length === watchlistState.groups.length) return;
    const created = nextState.groups[nextState.groups.length - 1];
    applyState(nextState);
    setSelectedGroupId(created.id);
    setFeedback(`Group "${created.name}" created.`);
    setNewGroupName('');
  };

  const renameGroupByPrompt = (groupId, currentName) => {
    const name = window.prompt('New group name', currentName);
    if (!name) return;
    const nextState = renameGroup(watchlistState, groupId, name);
    applyState(nextState);
    setFeedback(`Group renamed to "${name.trim()}".`);
  };

  const removeSymbol = (symbol) => {
    const nextState = removeWatchlistItem(watchlistState, symbol);
    applyState(nextState);
    setAnalysisMap((prev) => {
      const next = { ...prev };
      delete next[symbol];
      return next;
    });
  };

  const moveSymbol = (symbol, groupId) => {
    const nextState = moveWatchlistItem(watchlistState, symbol, groupId);
    applyState(nextState);
    setFeedback(`${symbol} moved successfully.`);
  };

  const clearAll = () => {
    applyState({ groups: watchlistState.groups, items: [] });
    setAnalysisMap({});
  };

  const formatNumber = (n) => (n == null ? 'N/A' : typeof n === 'number' ? n.toFixed(2) : n);

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1.5, md: 3 } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3, fontWeight: 600 }}>
        Watchlist
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardHeader
          title={
            <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
              <TableChartIcon sx={{ mr: 1 }} />
              Manage Watchlist and Groups
            </Box>
          }
          sx={{ bgcolor: 'primary.main', color: 'white', '& .MuiCardHeader-title': { fontWeight: 600 } }}
        />
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Add Symbol (TCS / TCS.NS / TCS.BO)"
                value={newSymbol}
                onChange={(e) => setNewSymbol(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addSymbol(); }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                select
                fullWidth
                label="Target Group"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
              >
                {watchlistState.groups.map((group) => (
                  <MenuItem key={group.id} value={group.id}>
                    {group.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={5}>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Button variant="contained" startIcon={<PlaylistAddIcon />} onClick={addSymbol}>
                  Add
                </Button>
                <Button variant="outlined" startIcon={<RefreshIcon />} onClick={refreshAll} disabled={loading || !symbols.length}>
                  {loading ? 'Refreshing...' : 'Refresh All'}
                </Button>
                <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={clearAll} disabled={!symbols.length}>
                  Clear All
                </Button>
                <Button variant="outlined" component={Link} href="/single-stock" startIcon={<SearchIcon />}>
                  Analyze Stock
                </Button>
                <Button variant="outlined" component={Link} href="/" startIcon={<HomeIcon />}>
                  Dashboard
                </Button>
              </Stack>
            </Grid>
          </Grid>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Create New Group"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') createGroup(); }}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Button variant="outlined" onClick={createGroup}>Create Group</Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {feedback && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}

      {watchlistState.groups.map((group) => {
        const groupRows = groupedItems.get(group.id) || [];
        return (
          <Card key={group.id} sx={{ mb: 3 }}>
            <CardHeader
              title={
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h6">{group.name}</Typography>
                  <Chip size="small" label={`${groupRows.length} symbols`} />
                </Stack>
              }
              action={group.id !== 'default' ? (
                <Button
                  size="small"
                  variant="text"
                  startIcon={<DriveFileRenameOutlineIcon />}
                  onClick={() => renameGroupByPrompt(group.id, group.name)}
                >
                  Rename
                </Button>
              ) : null}
              sx={{ bgcolor: 'grey.100', '& .MuiCardHeader-title': { fontWeight: 600 } }}
            />
            <CardContent sx={{ p: 0 }}>
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Symbol</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Price</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>EMA Fast</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>EMA Slow</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>E (Score)</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Stage</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Signal</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Move Group</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupRows.length === 0 && (
                      <tr>
                        <td colSpan={9} style={{ padding: 16, textAlign: 'center', color: '#6b7280' }}>
                          No symbols in this group.
                        </td>
                      </tr>
                    )}
                    {groupRows.map((item) => {
                      const data = analysisMap[item.symbol];
                      const ok = data?.status === 'success';
                      return (
                        <tr key={item.symbol} style={{ borderBottom: '1px solid #e0e0e0' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <strong>{item.symbol}</strong>
                          </td>
                          <td style={{ padding: '12px 16px' }}>{ok ? `Rs. ${formatNumber(data.price)}` : 'N/A'}</td>
                          <td style={{ padding: '12px 16px' }}>{ok ? formatNumber(data.ema9) : 'N/A'}</td>
                          <td style={{ padding: '12px 16px' }}>{ok ? formatNumber(data.ema26) : 'N/A'}</td>
                          <td style={{ padding: '12px 16px' }}>
                            {ok ? (
                              <Typography component="span" sx={{
                                color:
                                  data.stage === 'Very Attractive' || data.stage === 'Attractive' ? 'success.main' :
                                  data.stage === 'Moderate' ? 'info.main' :
                                  data.stage === 'Risky' ? 'warning.main' : 'error.main',
                                fontWeight: 600,
                              }}>
                                {formatNumber(data.e)}
                              </Typography>
                            ) : 'N/A'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {ok ? <StageChip stage={data.stage} /> : 'N/A'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <SignalChip signal={data?.signal} type={data?.signal_type} status={data?.status} />
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <TextField
                              select
                              size="small"
                              value={item.groupId}
                              onChange={(e) => moveSymbol(item.symbol, e.target.value)}
                              sx={{ minWidth: 150 }}
                            >
                              {watchlistState.groups.map((g) => (
                                <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>
                              ))}
                            </TextField>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <Stack direction="row" spacing={1}>
                              <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => removeSymbol(item.symbol)}>
                                Remove
                              </Button>
                              <Button size="small" variant="outlined" component={Link} href={`/single-stock?symbol=${encodeURIComponent(item.symbol)}`}>
                                Details
                              </Button>
                            </Stack>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Box>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
}
