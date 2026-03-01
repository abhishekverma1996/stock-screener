'use client';
import React, { useState, useMemo } from 'react';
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
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Link as MuiLink,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BoltIcon from '@mui/icons-material/Bolt';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import HomeIcon from '@mui/icons-material/Home';
import TableChartIcon from '@mui/icons-material/TableChart';
import FilterListIcon from '@mui/icons-material/FilterList';
import Link from 'next/link';
import CalculatorIcon from '@mui/icons-material/Calculate';
import InfoIcon from '@mui/icons-material/Info';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import ArrowCircleUpIcon from '@mui/icons-material/ArrowCircleUp';
import ArrowCircleDownIcon from '@mui/icons-material/ArrowCircleDown';
import TrendingUp from '@mui/icons-material/TrendingUp';
import WarningIcon from '@mui/icons-material/Warning';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import { getApiBaseUrl } from '@/lib/apiBaseUrl';
import {
  loadWatchlistState,
  saveWatchlistState,
  upsertWatchlistItem,
} from '@/lib/watchlist';

export default function BSEPage() {
  const [fastPeriod, setFastPeriod] = useState(9);
  const [slowPeriod, setSlowPeriod] = useState(26);
  const [weightD1, setWeightD1] = useState(50);
  const [weightD2, setWeightD2] = useState(50);
  const [results, setResults] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentFilter, setCurrentFilter] = useState('all');
  const [watchlistMessage, setWatchlistMessage] = useState('');

 const sortedResults = useMemo(() => {
  if (!results) return [];

  // Step 1: Only successful rows
  let sorted = results.filter(r => r.status === "success");

  // Step 2: Remove invalid stage rows
  sorted = sorted.filter(
    r => r.stage !== "Invalid / Overextended"
  );

  // Step 3: Remove zero or null E values
  sorted = sorted.filter(
    r => r.e !== null && r.e !== undefined && r.e !== 0
  );

  // Step 4: Apply Filter Buttons
  if (currentFilter !== "all") {
    sorted = sorted.filter(result => {
      const signalType = result.signal_type || "";

      if (currentFilter === "bullish") {
        return signalType.includes("bullish") && !signalType.includes("fresh");
      }
      if (currentFilter === "bearish") {
        return signalType.includes("bearish") && !signalType.includes("fresh");
      }
      if (currentFilter === "fresh") {
        return signalType.includes("fresh");
      }

      return true;
    });
  }

  // Step 5: Apply Sorting
  if (sortConfig.key) {
    sorted.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];

      if (aVal == null) return 1;
      if (bVal == null) return -1;

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortConfig.direction === "asc"
          ? aVal - bVal
          : bVal - aVal;
      }

      return sortConfig.direction === "asc"
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }

  return sorted;

}, [results, currentFilter, sortConfig]);


  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleAddToWatchlist = (symbol) => {
    const current = loadWatchlistState();
    const defaultGroupId = current.groups[0]?.id || 'default';
    const { nextState, action } = upsertWatchlistItem(current, symbol, defaultGroupId);
    saveWatchlistState(nextState);

    if (action === 'added') setWatchlistMessage(`${symbol} added to watchlist.`);
    if (action === 'moved') setWatchlistMessage(`${symbol} moved to default group.`);
    if (action === 'exists') setWatchlistMessage(`${symbol} already in watchlist.`);
  };

  const handleScan = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);
    setStats(null);

    try {
     const response = await fetch(
  `${getApiBaseUrl()}/api/scan-sensex30?fast_period=${fastPeriod}&slow_period=${slowPeriod}&weight_d1=${weightD1}&weight_d2=${weightD2}`,
    {
     method: 'GET',
    }
    );


      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to scan BSE stocks');
      }

      const data = await response.json();
      setResults(data.results || []);
      setStats(data.stats || null);
    } catch (err) {
      setError(err.message || 'Failed to connect to the server. Please ensure the FastAPI backend is running.');
    }

    setLoading(false);
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return 'N/A';
    return typeof num === 'number' ? num.toFixed(2) : num;
  };

  const getD1Color = (d1) => {
    if (!d1) return 'text.secondary';
    if (d1 > 50) return 'error.main';
    if (d1 > 20) return 'warning.main';
    return 'success.main';
  };

 const getStageColor = (stage) => {
  switch(stage) {
    case "Very Attractive":
    case "Attractive":
      return "success";
    case "Moderate":
      return "info";
    case "Risky":
      return "warning";
    default:
      return "error";
  }
};



  const getSignalBadge = (signal, signalType, status) => {
    if (status !== 'success') {
      return (
        <Chip
          label="Error"
          color="default"
          size="medium"
          icon={<WarningIcon sx={{ fontSize: 16 }} />}
          sx={{ fontWeight: 600, fontSize: '0.9rem', px: 1 }}
        />
      );
    }

    const configs = {
      bullish: {
        color: 'success',
        icon: <ArrowCircleUpIcon sx={{ fontSize: 16, mr: 0.5 }} />,
        label: signal,
        className: 'badge-bullish',
      },
      bearish: {
        color: 'error',
        icon: <ArrowCircleDownIcon sx={{ fontSize: 16, mr: 0.5 }} />,
        label: signal,
        className: 'badge-bearish',
      },
      fresh_bullish: {
        color: 'info',
        icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} />,
        label: signal,
        className: 'badge-fresh-bullish',
      },
      fresh_bearish: {
        color: 'warning',
        icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} />,
        label: signal,
        className: 'badge-fresh-bearish',
      },
    };

    const config = configs[signalType] || { color: 'default', icon: null, label: signal || 'Error', className: 'badge-error' };
    return (
      <Chip
        label={config.label}
        color={config.color}
        size="medium"
        sx={{ fontWeight: 600, fontSize: '0.9rem', px: 1 }}
        icon={config.icon}
      />
    );
  };

  const StatCard = ({ icon, value, label, color }) => (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          bgcolor: color,
        }}
      />
      <CardContent sx={{ textAlign: 'center', pt: 3 }}>
        <Box sx={{ color: color, mb: 1 }}>{icon}</Box>
        <Typography variant="h4" component="div" sx={{ fontWeight: 700, mb: 0.5 }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </CardContent>
    </Card>
  );

  const QuickLink = ({ href, icon, children }) => (
    <MuiLink
      component={Link}
      href={href}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: 2,
        py: 1,
        mx: 1,
        my: 0.5,
        bgcolor: 'grey.100',
        borderRadius: 1,
        textDecoration: 'none',
        color: 'text.primary',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          bgcolor: 'primary.main',
          color: 'white',
          transform: 'translateY(-2px)',
        },
      }}
    >
      {icon}
      <Box component="span" sx={{ ml: 0.5 }}>
        {children}
      </Box>
    </MuiLink>
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1.5, md: 3 } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3, fontWeight: 600 }}>
        <StorefrontIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
        BSE Stock Scanner
      </Typography>

      {/* Scan Form */}
      <Card sx={{ mb: 4 }}>
        <CardHeader
          title={
            <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
              <SearchIcon sx={{ mr: 1 }} />
              Scan BSE Sensex30 Stocks
            </Box>
          }
          sx={{ bgcolor: 'primary.main', color: 'white', '& .MuiCardHeader-title': { fontWeight: 600 } }}
        />
        <CardContent>
          <form onSubmit={handleScan}>
            <Grid container spacing={3} alignItems="flex-end">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label={
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                      <TrendingUpIcon sx={{ mr: 0.5, color: 'info.main' }} />
                      Fast EMA Period
                    </Box>
                  }
                  type="number"
                  value={fastPeriod}
                  onChange={(e) => setFastPeriod(Number(e.target.value))}
                  inputProps={{ min: 1, max: 100 }}
                  size="medium"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label={
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                      <TrendingDownIcon sx={{ mr: 0.5, color: 'warning.main' }} />
                      Slow EMA Period
                    </Box>
                  }
                  type="number"
                  value={slowPeriod}
                  onChange={(e) => setSlowPeriod(Number(e.target.value))}
                  inputProps={{ min: 1, max: 100 }}
                  size="medium"
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Weight D1"
                  type="number"
                  value={weightD1}
                  onChange={(e) => setWeightD1(Number(e.target.value))}
                  inputProps={{ min: 0, max: 100 }}
                  size="medium"
                  helperText={`Total: ${weightD1 + weightD2}`}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Weight D2"
                  type="number"
                  value={weightD2}
                  onChange={(e) => setWeightD2(Number(e.target.value))}
                  inputProps={{ min: 0, max: 100 }}
                  size="medium"
                  helperText={weightD1 + weightD2 === 100 ? 'Valid' : 'Must = 100'}
                  error={weightD1 + weightD2 !== 100}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={loading || weightD1 + weightD2 !== 100}
                  startIcon={<SearchIcon />}
                  sx={{ py: 1.5 }}
                >
                  {loading ? 'Scanning...' : 'Scan Sensex30 Stocks'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}
      {watchlistMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setWatchlistMessage('')}>
          {watchlistMessage}
        </Alert>
      )}

      {results && results.length > 0 && (
        <>
          {/* Stats Cards */}
          {stats && (
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={6} md={3}>
                <StatCard
                  icon={<TableChartIcon sx={{ fontSize: 40 }} />}
                  value={stats.total || 0}
                  label="Total Stocks"
                  color="primary.main"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <StatCard
                  icon={<ArrowCircleUpIcon sx={{ fontSize: 40, color: 'success.main' }} />}
                  value={stats.bullish || 0}
                  label="Bullish"
                  color="success.main"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <StatCard
                  icon={<ArrowCircleDownIcon sx={{ fontSize: 40, color: 'error.main' }} />}
                  value={stats.bearish || 0}
                  label="Bearish"
                  color="error.main"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <StatCard
                  icon={<BoltIcon sx={{ fontSize: 40, color: 'info.main' }} />}
                  value={(stats.fresh_bullish || 0) + (stats.fresh_bearish || 0)}
                  label="Fresh Crossovers"
                  color="info.main"
                />
              </Grid>
            </Grid>
          )}

          {/* Results Table */}
          <Card>
            <CardHeader
              title={
                <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                  <TableChartIcon sx={{ mr: 1 }} />
                  Scan Results with Investment Ratio
                </Box>
              }
              sx={{ bgcolor: 'grey.100', '& .MuiCardHeader-title': { fontWeight: 600 } }}
            />
            <CardContent sx={{ p: 0 }}>
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th
                        onClick={() => handleSort('symbol')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          Symbol
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('price')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'right',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        Price
                      </th>
                      <th
                        onClick={() => handleSort('ema9')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'right',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <TrendingUpIcon sx={{ mr: 0.5, color: 'info.main', fontSize: 18 }} />
                          EMA Fast
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('ema26')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'right',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <TrendingDownIcon sx={{ mr: 0.5, color: 'warning.main', fontSize: 18 }} />
                          EMA Slow ({slowPeriod})
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('d1')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalculatorIcon sx={{ mr: 0.5, fontSize: 18 }} />
                          D1
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('d2')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalculatorIcon sx={{ mr: 0.5, fontSize: 18 }} />
                          D2
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('d')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalculatorIcon sx={{ mr: 0.5, fontSize: 18 }} />
                          D
                        </Box>
                      </th>
                       <th
                        onClick={() => handleSort('e')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalculatorIcon sx={{ mr: 0.5, fontSize: 18 }} />
                          Score (E)
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('w')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalculatorIcon sx={{ mr: 0.5, fontSize: 18 }} />
                          Weighted Score (W)
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('stage')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          <TrendingUp sx={{ mr: 0.5, fontSize: 18 }} />
                          Stage
                        </Box>
                      </th>
                      <th
                        onClick={() => handleSort('signal_type')}
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          Signal
                        </Box>
                      </th>
                      <th
                        style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          borderBottom: '2px solid #e0e0e0',
                          fontWeight: 600,
                        }}
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedResults.map((result, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid #e0e0e0' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <strong>{result.symbol}</strong>
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          {result.status === 'success' ? (
                            `₹${formatNumber(result.price)}`
                          ) : (
                            <Typography component="span" color="text.secondary">N/A</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          {result.status === 'success' ? (
                            formatNumber(result.ema9)
                          ) : (
                            <Typography component="span" color="text.secondary">N/A</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          {result.status === 'success' ? (
                            formatNumber(result.ema26)
                          ) : (
                            <Typography component="span" color="text.secondary">N/A</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.d1 !== undefined && result.d1 !== null ? (
                            <Typography
                              component="span"
                              sx={{ color: getD1Color(result.d1), fontWeight: 500 }}
                            >
                              {formatNumber(result.d1)}
                            </Typography>
                          ) : (
                            <Typography component="span" color="text.secondary">-</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.d2 !== undefined && result.d2 !== null ?(
                            formatNumber(result.d2)
                          ) : (
                            <Typography component="span" color="text.secondary">-</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.d !== undefined && result.d !== null ? (
                            formatNumber(result.d)
                          ) : (
                            <Typography component="span" color="text.secondary">-</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.e !== undefined && result.e !== null ? (
                            <Typography
                              component="span"
                              sx={{
                                color:
                                result.stage === 'Very Attractive' || result.stage === 'Attractive'
                                ? 'success.main'
                                : result.stage === 'Moderate'
                                ? 'info.main'
                                : result.stage === 'Risky'
                                ? 'warning.main'
                                : 'error.main',
                                fontWeight: 500,
                              }}
                            >
                              {formatNumber(result.e)}
                            </Typography>
                          ) : (
                            <Typography component="span" color="text.secondary">-</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.w !== undefined && result.w !== null ? (
                            <Typography
                              component="span"
                              sx={{
                                color: '#6f42c1',
                                fontWeight: 500,
                              }}
                            >
                              {formatNumber(result.w)}
                            </Typography>
                          ) : (
                            <Typography component="span" color="text.secondary">-</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {result.status === 'success' && result.stage ? (
                            <Chip
                              label={result.stage}
                              color={getStageColor(result.stage)}
                              size="medium"
                              sx={{ fontWeight: 600 }}
                            />
                          ) : (
                            <Typography component="span" color="text.secondary">N/A</Typography>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                          {getSignalBadge(result.signal, result.signal_type, result.status)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                            <Button
                              variant="outlined"
                              size="small"
                              href={`/single-stock?symbol=${result.symbol}`}
                              startIcon={<VisibilityIcon />}
                            >
                              View
                            </Button>
                            <Button
                              variant="contained"
                              size="small"
                              onClick={() => handleAddToWatchlist(result.symbol)}
                              startIcon={<PlaylistAddIcon />}
                            >
                              Add
                            </Button>
                          </Stack>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            </CardContent>
          </Card>

          {/* Filter Buttons */}
          <Box sx={{ mt: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant={currentFilter === 'all' ? 'contained' : 'outlined'}
              color={currentFilter === 'all' ? 'primary' : 'inherit'}
              onClick={() => setCurrentFilter('all')}
              startIcon={<FilterListIcon />}
              sx={{ textTransform: 'none' }}
            >
              Show All
            </Button>
            <Button
              variant={currentFilter === 'bullish' ? 'contained' : 'outlined'}
              color={currentFilter === 'bullish' ? 'success' : 'inherit'}
              onClick={() => setCurrentFilter('bullish')}
              startIcon={<ArrowCircleUpIcon />}
              sx={{ textTransform: 'none' }}
            >
              Bullish Only
            </Button>
            <Button
              variant={currentFilter === 'bearish' ? 'contained' : 'outlined'}
              color={currentFilter === 'bearish' ? 'error' : 'inherit'}
              onClick={() => setCurrentFilter('bearish')}
              startIcon={<ArrowCircleDownIcon />}
              sx={{ textTransform: 'none' }}
            >
              Bearish Only
            </Button>
            <Button
              variant={currentFilter === 'fresh' ? 'contained' : 'outlined'}
              color={currentFilter === 'fresh' ? 'info' : 'inherit'}
              onClick={() => setCurrentFilter('fresh')}
              startIcon={<BoltIcon />}
              sx={{ textTransform: 'none' }}
            >
              Fresh Crossovers
            </Button>
          </Box>
        </>
      )}

      {/* Quick Links */}
      <Card sx={{ mt: 4 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            <Link href="/scan-bse" passHref legacyBehavior>
              <MuiLink sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'text.primary' }}>
                <LinkIcon sx={{ mr: 1 }} />
                Quick Links
              </MuiLink>
            </Link>
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
            <QuickLink href="/scan-bse" icon={<RefreshIcon />}>
              Rescan BSE Stocks
            </QuickLink>
            <QuickLink href="/single-stock" icon={<SearchIcon />}>
              Analyze Single Stock
            </QuickLink>
            <QuickLink href="/multi-stock" icon={<TableChartIcon />}>
              Scan NSE Stocks
            </QuickLink>
            <QuickLink href="/" icon={<HomeIcon />}>
              Back to Dashboard
            </QuickLink>
          </Box>
        </CardContent>
      </Card>

      {/* Investment Score Explanation */}
      <Card sx={{ mt: 4 }}>
        <CardHeader
          title={
            <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
              <InfoIcon sx={{ mr: 1 }} />
              Bullish Investment Score Formula
            </Box>
          }
          sx={{ bgcolor: 'primary.main', color: 'white', '& .MuiCardHeader-title': { fontWeight: 600 } }}
        />
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            Formula (Bullish Only):
          </Typography>
          <Alert severity="primary" sx={{ mb: 3 }}>
            <Typography component="div" sx={{ fontFamily: 'monospace', fontSize: '1rem' }}>
              D1 = Price - EMA{fastPeriod}
              <br />
              D2 = EMA{fastPeriod} - EMA{slowPeriod}
              <br />
              D = (D1 + D2) / 2
              <br />
              E = Price / D
            </Typography>
          </Alert>
          <Alert severity="info" sx={{ mb: 0 }}>
            <Box component="div" sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <LightbulbIcon sx={{ mr: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0 }}>
                How to Interpret:
              </Typography>
            </Box>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>Low E</strong> = Early stage bullish (better entry)
              </li>
              <li>
                <strong>High E</strong> = Stretched (higher risk)
              </li>
              <li>
                <strong>Lowest E</strong> = Best early stage candidate
              </li>
              <li>
                <strong>Highest E</strong> = Overextended
              </li>
              <li>
                <strong>Formula only applies</strong> to bullish stocks
              </li>
            </ul>
          </Alert>
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Chip label="Very Early / Early" color="success" sx={{ mr: 1 }} />
                <Typography variant="body2">Best entry points</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Chip label="Mid Stage" color="info" sx={{ mr: 1 }} />
                <Typography variant="body2">Still good opportunities</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Chip label="Late / Stretched" color="error" sx={{ mr: 1 }} />
                <Typography variant="body2">Higher risk, lower returns</Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}

function LinkIcon(props) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
