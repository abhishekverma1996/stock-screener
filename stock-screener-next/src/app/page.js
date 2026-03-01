'use client';
import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  TextField,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  InputAdornment,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BoltIcon from '@mui/icons-material/Bolt';
import SearchIcon from '@mui/icons-material/Search';
import CollectionsIcon from '@mui/icons-material/Collections';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import DashboardIcon from '@mui/icons-material/Dashboard';
import Link from 'next/link';

export default function Dashboard() {
  const [symbol, setSymbol] = useState('');
  const [fastPeriod, setFastPeriod] = useState(9);
  const [slowPeriod, setSlowPeriod] = useState(26);
  const [loading, setLoading] = useState(false);

  // Sample data - in production, fetch from API
  const stats = {
    total: 50,
    bullish: 23,
    bearish: 19,
    fresh_bullish: 5,
    fresh_bearish: 3,
  };

  const freshBullish = ['TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'SBIN.NS', 'ICICIBANK.NS'];
  const freshBearish = ['RELIANCE.NS', 'ADANIPORTS.NS', 'BAJFINANCE.NS'];

  const handleQuickScan = async (e) => {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      window.location.href = `/single-stock?symbol=${symbol}&fast_period=${fastPeriod}&slow_period=${slowPeriod}`;
    }, 1000);
  };

  return (
    <Box className="fade-in">
      <Typography variant="h4" className="page-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <DashboardIcon sx={{ mr: 1 }} />
        Dashboard
      </Typography>

      {/* Welcome Card */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <TrendingUpIcon sx={{ color: 'primary.main', mr: 1 }} />
            Welcome to Stock Screener
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            Professional EMA Crossover Analysis Tool for Indian Stock Market (NSE)
          </Typography>
          <Box className="quick-links">
            <Link href="/single-stock" className="quick-link">
              <SearchIcon sx={{ fontSize: 16, mr: 0.5 }} />
              Analyze Stock
            </Link>
            <Link href="/multi-stock" className="quick-link">
              <CollectionsIcon sx={{ fontSize: 16, mr: 0.5 }} />
              Scan Nifty 50
            </Link>
            <Link href="/docs" className="quick-link">
              <MenuBookIcon sx={{ fontSize: 16, mr: 0.5 }} />
              API Documentation
            </Link>
          </Box>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Box className="stat-card total">
            <Box className="stat-icon">
              <CollectionsIcon sx={{ color: 'primary.main' }} />
            </Box>
            <Box className="stat-value">{stats.total}</Box>
            <Box className="stat-label">Total Scanned</Box>
          </Box>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Box className="stat-card bullish">
            <Box className="stat-icon">
              <TrendingUpIcon sx={{ color: 'success.main' }} />
            </Box>
            <Box className="stat-value">{stats.bullish}</Box>
            <Box className="stat-label">Bullish</Box>
          </Box>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Box className="stat-card bearish">
            <Box className="stat-icon">
              <TrendingDownIcon sx={{ color: 'error.main' }} />
            </Box>
            <Box className="stat-value">{stats.bearish}</Box>
            <Box className="stat-label">Bearish</Box>
          </Box>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Box className="stat-card fresh">
            <Box className="stat-icon">
              <BoltIcon sx={{ color: 'info.main' }} />
            </Box>
            <Box className="stat-value">{stats.fresh_bullish + stats.fresh_bearish}</Box>
            <Box className="stat-label">Fresh Crossovers</Box>
          </Box>
        </Grid>
      </Grid>

      {/* Fresh Signals Row */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ bgcolor: 'success.main', color: 'white', py: 1.5 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingUpIcon sx={{ mr: 1 }} />
                Fresh Bullish Crossovers
              </Typography>
            </CardContent>
            <CardContent>
              {freshBullish.length > 0 ? (
                <List disablePadding>
                  {freshBullish.map((stock) => (
                    <ListItem
                      key={stock}
                      button
                      component={Link}
                      href={`/single-stock?symbol=${stock}`}
                      sx={{
                        borderRadius: 1,
                        mb: 0.5,
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
                      }}
                    >
                      <ListItemIcon>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          ₹
                        </Typography>
                      </ListItemIcon>
                      <ListItemText primary={stock} />
                      <Chip label="Bullish" color="success" size="small" />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                  <Typography variant="body1">No fresh bullish crossovers found</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ bgcolor: 'error.main', color: 'white', py: 1.5 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingDownIcon sx={{ mr: 1 }} />
                Fresh Bearish Crossovers
              </Typography>
            </CardContent>
            <CardContent>
              {freshBearish.length > 0 ? (
                <List disablePadding>
                  {freshBearish.map((stock) => (
                    <ListItem
                      key={stock}
                      button
                      component={Link}
                      href={`/single-stock?symbol=${stock}`}
                      sx={{
                        borderRadius: 1,
                        mb: 0.5,
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
                      }}
                    >
                      <ListItemIcon>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          ₹
                        </Typography>
                      </ListItemIcon>
                      <ListItemText primary={stock} />
                      <Chip label="Bearish" color="error" size="small" />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                  <Typography variant="body1">No fresh bearish crossovers found</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* How It Works */}
      <Card sx={{ mb: 4 }}>
        <CardContent sx={{ bgcolor: 'primary.main', color: 'white', py: 1.5 }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
            How EMA Crossover Works
          </Typography>
        </CardContent>
        <CardContent>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ color: 'success.main', mb: 1, display: 'flex', alignItems: 'center' }}>
                <TrendingUpIcon sx={{ mr: 1 }} />
                Bullish Signal
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                When Fast EMA crosses above Slow EMA, indicating potential upward momentum.
              </Typography>
              <ul>
                <li>
                  <strong>Fresh Bullish:</strong> Today&apos;s Fast EMA &gt; Slow EMA AND Yesterday&apos;s Fast EMA &lt;= Slow EMA
                </li>
                <li>
                  <strong>Bullish:</strong> Fast EMA &gt; Slow EMA (maintaining upward trend)
                </li>
              </ul>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ color: 'error.main', mb: 1, display: 'flex', alignItems: 'center' }}>
                <TrendingDownIcon sx={{ mr: 1 }} />
                Bearish Signal
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                When Fast EMA crosses below Slow EMA, indicating potential downward momentum.
              </Typography>
              <ul>
                <li>
                  <strong>Fresh Bearish:</strong> Today&apos;s Fast EMA &lt; Slow EMA AND Yesterday&apos;s Fast EMA &gt;= Slow EMA
                </li>
                <li>
                  <strong>Bearish:</strong> Fast EMA &lt; Slow EMA (maintaining downward trend)
                </li>
              </ul>
            </Grid>
          </Grid>
          <Alert severity="info" sx={{ mt: 2 }}>
            <strong>Tip:</strong> Default EMA periods are Fast = 9, Slow = 26. You can customize these values in the Single Stock Analyzer.
          </Alert>
        </CardContent>
      </Card>

      {/* Quick Scan Form */}
      <Card>
        <CardContent sx={{ bgcolor: 'primary.main', color: 'white', py: 1.5 }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
            <BoltIcon sx={{ mr: 1 }} />
            Quick Stock Analysis
          </Typography>
        </CardContent>
        <CardContent>
          <form onSubmit={handleQuickScan}>
            <Grid container spacing={2} alignItems="flex-end">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Stock Symbol"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  placeholder="e.g., TCS.NS"
                  required
                  helperText="Enter NSE symbol with .NS suffix"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Fast EMA"
                  type="number"
                  value={fastPeriod}
                  onChange={(e) => setFastPeriod(e.target.value)}
                  inputProps={{ min: 1, max: 100 }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Slow EMA"
                  type="number"
                  value={slowPeriod}
                  onChange={(e) => setSlowPeriod(e.target.value)}
                  inputProps={{ min: 1, max: 100 }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  type="submit"
                  startIcon={<SearchIcon />}
                  disabled={loading}
                >
                  {loading ? 'Analyzing...' : 'Analyze'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
