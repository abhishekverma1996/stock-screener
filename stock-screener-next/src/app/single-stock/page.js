'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  TextField,
  Chip,
  Alert,
  AlertTitle,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Link as MuiLink,
  Stack,
  Autocomplete,
  CircularProgress,
  LinearProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import HomeIcon from '@mui/icons-material/Home';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import { getApiBaseUrl } from '@/lib/apiBaseUrl';
import {
  addGroup,
  ensureWatchlistState,
  loadWatchlistState,
  saveWatchlistState,
  upsertWatchlistItem,
} from '@/lib/watchlist';

const INTERVAL_OPTIONS = [
  { value: '1D', label: '1D', interval: '1m', days: 1 },
  { value: '5D', label: '5D', interval: '5m', days: 5 },
  { value: '1M', label: '1M', interval: '30m', days: 30 },
  { value: '6M', label: '6M', interval: '1d', days: 180 },
  { value: 'YTD', label: 'YTD', interval: '1d', mode: 'ytd' },
  { value: '1Y', label: '1Y', interval: '1d', days: 365 },
  { value: '5Y', label: '5Y', interval: '1wk', days: 365 * 5 },
  { value: 'ALL', label: 'All', interval: '1mo', mode: 'all' },
];

export default function SingleStock() {
  const [symbol, setSymbol] = useState('');
  const [fastPeriod, setFastPeriod] = useState(9);
  const [slowPeriod, setSlowPeriod] = useState(26);
  const [weightD1, setWeightD1] = useState(60);
  const [weightD2, setWeightD2] = useState(40);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exchange, setExchange] = useState('NSE');
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [openAuto, setOpenAuto] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const chartContainerRef = useRef(null);
  const autoCacheRef = useRef(new Map());
  const searchParams = useSearchParams();
  const [watchlistState, setWatchlistState] = useState(ensureWatchlistState());
  const [watchlistGroupId, setWatchlistGroupId] = useState('default');
  const [newWatchlistGroup, setNewWatchlistGroup] = useState('');
  const [watchlistMessage, setWatchlistMessage] = useState('');
  const [chartInterval, setChartInterval] = useState('1D');
  const [chartMeta, setChartMeta] = useState({ lastCandleIst: '', points: 0 });
  const [mtfTrend, setMtfTrend] = useState(null);
  const [supportLevels, setSupportLevels] = useState([]);
  const [resistanceLevels, setResistanceLevels] = useState([]);
  const [distanceToSupportPercent, setDistanceToSupportPercent] = useState(null);
  const [distanceToResistancePercent, setDistanceToResistancePercent] = useState(null);
  const levelSeriesRef = useRef([]);
  const chartTimeRangeRef = useRef({ from: null, to: null });
  const lwRef = useRef(null);
  const [breakoutData, setBreakoutData] = useState({ status: false });
  const [tradeConfluence, setTradeConfluence] = useState({
    tradeScore: null,
    grade: null,
    interpretation: '',
    scoreBreakdown: {},
    emaTrend: null,
    d1: null,
    d2: null,
  });

  const applyWatchlistState = (nextState) => {
    const normalized = ensureWatchlistState(nextState);
    setWatchlistState(normalized);
    saveWatchlistState(normalized);
  };

  useEffect(() => {
    const initial = loadWatchlistState();
    setWatchlistState(initial);
  }, []);

  useEffect(() => {
    if (!watchlistState.groups.some((group) => group.id === watchlistGroupId)) {
      setWatchlistGroupId(watchlistState.groups[0]?.id || 'default');
    }
  }, [watchlistState.groups, watchlistGroupId]);

  const analyzeSymbolWithSuffix = async (sym) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setMtfTrend(null);
    setSupportLevels([]);
    setResistanceLevels([]);
    setDistanceToSupportPercent(null);
    setDistanceToResistancePercent(null);
    setBreakoutData({ status: false });
    setTradeConfluence({
      tradeScore: null,
      grade: null,
      interpretation: '',
      scoreBreakdown: {},
      emaTrend: null,
      d1: null,
      d2: null,
    });
    try {
      const response = await fetch(
        `${getApiBaseUrl()}/analyze/${encodeURIComponent(sym)}?fast_period=${fastPeriod}&slow_period=${slowPeriod}&weight_d1=${weightD1}&weight_d2=${weightD2}`
      );
      if (!response.ok) {
        let errorData = {};
        try { errorData = await response.json(); } catch {}
        throw new Error(errorData.error || 'Failed to analyze stock');
      }
      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to the server. Please ensure the FastAPI backend is running.');
    } finally {
      setLoading(false);
    }
  };

  // Lightweight Charts loader to avoid webpack https import error
  const loadLightweightCharts = () => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') return reject(new Error('window unavailable'));
      if (window.LightweightCharts) return resolve(window.LightweightCharts);
      const scriptId = 'lw-charts-script';
      const existing = document.getElementById(scriptId);
      const waitForGlobal = () => {
        if (window.LightweightCharts) return resolve(window.LightweightCharts);
        setTimeout(waitForGlobal, 50);
      };
      if (existing) {
        waitForGlobal();
        return;
      }
      const s = document.createElement('script');
      s.id = scriptId;
      s.src = 'https://unpkg.com/lightweight-charts/dist/lightweight-charts.standalone.production.js';
      s.async = true;
      s.onload = () => {
        if (window.LightweightCharts) resolve(window.LightweightCharts);
        else reject(new Error('LightweightCharts not available after load'));
      };
      s.onerror = () => reject(new Error('Failed to load Lightweight Charts'));
      document.body.appendChild(s);
    });
  };


  const handleAnalyze = async () => {
    console.log('handleAnalyze called');
    setLoading(true);
    setError(null);
    setResult(null);
    setMtfTrend(null);
    setSupportLevels([]);
    setResistanceLevels([]);
    setDistanceToSupportPercent(null);
    setDistanceToResistancePercent(null);
    setBreakoutData({ status: false });
    setTradeConfluence({
      tradeScore: null,
      grade: null,
      interpretation: '',
      scoreBreakdown: {},
      emaTrend: null,
      d1: null,
      d2: null,
    });

    try {
      const formattedSymbol =
        exchange === 'NSE'
          ? `${symbol.replace(/\s+/g, '')}.NS`
          : `${symbol.replace(/\s+/g, '')}.BO`;

    const response = await fetch(
      `${getApiBaseUrl()}/analyze/${encodeURIComponent(formattedSymbol)}?fast_period=${fastPeriod}&slow_period=${slowPeriod}&weight_d1=${weightD1}&weight_d2=${weightD2}`
    );


      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to analyze stock');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to the server. Please ensure the FastAPI backend is running.');
    }

    setLoading(false);
  };

  const handleCreateWatchlistGroup = () => {
    const next = addGroup(watchlistState, newWatchlistGroup);
    if (next.groups.length === watchlistState.groups.length) return;
    const created = next.groups[next.groups.length - 1];
    applyWatchlistState(next);
    setWatchlistGroupId(created.id);
    setNewWatchlistGroup('');
    setWatchlistMessage(`Group "${created.name}" created.`);
  };

  const handleAddToWatchlist = () => {
    if (!result?.symbol) return;

    let next = watchlistState;
    let createdGroupId = null;
    if (newWatchlistGroup.trim()) {
      const beforeCount = next.groups.length;
      next = addGroup(next, newWatchlistGroup);
      if (next.groups.length > beforeCount) {
        createdGroupId = next.groups[next.groups.length - 1]?.id || null;
      }
    }

    const targetGroupId =
      createdGroupId ||
      (next.groups.some((group) => group.id === watchlistGroupId)
        ? watchlistGroupId
        : next.groups[0]?.id || 'default');

    const { nextState, action } = upsertWatchlistItem(next, result.symbol, targetGroupId);
    applyWatchlistState(nextState);
    setWatchlistGroupId(targetGroupId);
    setNewWatchlistGroup('');

    if (action === 'added') setWatchlistMessage(`${result.symbol} added to watchlist.`);
    if (action === 'moved') setWatchlistMessage(`${result.symbol} moved to selected group.`);
    if (action === 'exists') setWatchlistMessage(`${result.symbol} already exists in this group.`);
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return 'N/A';
    return typeof num === 'number' ? num.toFixed(2) : num;
  };

  const clampWeight = (value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return 0;
    return Math.max(0, Math.min(100, parsed));
  };

  const handleWeightD1Change = (eventOrValue) => {
    const rawValue =
      eventOrValue && typeof eventOrValue === 'object' && 'target' in eventOrValue
        ? eventOrValue.target.value
        : eventOrValue;
    const nextD1 = clampWeight(rawValue);
    if (eventOrValue && typeof eventOrValue === 'object' && 'target' in eventOrValue) {
      eventOrValue.target.value = String(nextD1);
    }
    setWeightD1(nextD1);
    setWeightD2(100 - nextD1);
  };

  const handleWeightD2Change = (eventOrValue) => {
    const rawValue =
      eventOrValue && typeof eventOrValue === 'object' && 'target' in eventOrValue
        ? eventOrValue.target.value
        : eventOrValue;
    const nextD2 = clampWeight(rawValue);
    if (eventOrValue && typeof eventOrValue === 'object' && 'target' in eventOrValue) {
      eventOrValue.target.value = String(nextD2);
    }
    setWeightD2(nextD2);
    setWeightD1(100 - nextD2);
  };
  const formatPercent = (num) => {
    if (!Number.isFinite(Number(num))) return 'N/A';
    return `${Number(num).toFixed(2)}%`;
  };
  const formatLevels = (levels) => {
    if (!Array.isArray(levels) || levels.length === 0) return 'N/A';
    return levels.map((lvl) => Number(lvl).toFixed(2)).join(' | ');
  };
  const getGradeColor = (grade) => {
    if (grade === 'A') return 'success';
    if (grade === 'B') return 'info';
    if (grade === 'C') return 'warning';
    return 'error';
  };
  const tradeScoreValue = Number(tradeConfluence?.tradeScore);
  const hasTradeScore = Number.isFinite(tradeScoreValue);
  const isStrongSetup = hasTradeScore && tradeScoreValue >= 80;
  const isWeakSetup = hasTradeScore && tradeScoreValue < 40;
  const mtfMap = mtfTrend?.multiTimeframeTrend || {};
  const alignmentScore = Number(mtfTrend?.alignmentScore);
  const longDaily = mtfMap?.['1d'];
  const longWeekly = mtfMap?.['1w'];

  const shortTermRisk = (() => {
    const distRes = Number(distanceToResistancePercent);
    const isNearResistance = Number.isFinite(distRes) && distRes <= 2;
    if (breakoutData?.status === true && breakoutData?.type === 'bullish') {
      return {
        label: 'Low (buy zone)',
        icon: '🟢',
        color: '#2e7d32',
        detail: 'Bullish breakout confirmed with near-term upside momentum.',
      };
    }
    if (breakoutData?.status === true && breakoutData?.type === 'bearish') {
      return {
        label: 'High',
        icon: '🔥',
        color: '#c62828',
        detail: 'Bearish breakdown detected; short-term downside risk is elevated.',
      };
    }
    if (isNearResistance) {
      return {
        label: 'High (near resistance)',
        icon: '🔥',
        color: '#c62828',
        detail: 'Price is very close to resistance and may face rejection.',
      };
    }
    return {
      label: 'Moderate',
      icon: '⚡',
      color: '#ef6c00',
      detail: 'No immediate breakout signal; manage entries with confirmation.',
    };
  })();

  const longTermTrendView = (() => {
    const hasLongData = ['bullish', 'bearish'].includes(longDaily) && ['bullish', 'bearish'].includes(longWeekly);
    if (hasLongData && longDaily === 'bullish' && longWeekly === 'bullish' && Number.isFinite(alignmentScore) && alignmentScore >= 0.6) {
      return {
        label: 'Strong Bullish',
        icon: '📈',
        color: '#2e7d32',
        detail: `1D and 1W are bullish with alignment ${(alignmentScore * 100).toFixed(0)}%.`,
      };
    }
    if (hasLongData && longDaily === 'bearish' && longWeekly === 'bearish') {
      return {
        label: 'Bearish',
        icon: '📉',
        color: '#c62828',
        detail: 'Both 1D and 1W trends are bearish.',
      };
    }
    return {
      label: 'Neutral',
      icon: '📊',
      color: '#f9a825',
      detail: 'Timeframes are mixed; wait for stronger direction.',
    };
  })();

  const clearHorizontalLevels = (chart) => {
    if (!chart || !Array.isArray(levelSeriesRef.current)) return;
    levelSeriesRef.current.forEach((series) => {
      try {
        chart.removeSeries(series);
      } catch {
        // ignore stale series handles
      }
    });
    levelSeriesRef.current = [];
  };

  function drawHorizontalLevel(chart, level, color, dashed = false) {
    if (!chart) return null;
    const numericLevel = Number(level);
    if (!Number.isFinite(numericLevel)) return null;

    const from = chartTimeRangeRef.current?.from;
    const to = chartTimeRangeRef.current?.to;
    const LW = lwRef.current;
    if (from == null || to == null || !LW?.LineSeries) return null;

    const lineStyle = dashed ? (LW.LineStyle?.Dashed ?? 2) : (LW.LineStyle?.Solid ?? 0);
    const lineSeries = chart.addSeries(LW.LineSeries, {
      color,
      lineWidth: 2,
      lineStyle,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    lineSeries.setData([
      { time: from, value: numericLevel },
      { time: to, value: numericLevel },
    ]);
    levelSeriesRef.current.push(lineSeries);
    return lineSeries;
  }

  const getEValue = () => {
    if (result.e === undefined || result.e === null) return 'N/A';
    return typeof result.e === 'number' ? result.e.toFixed(2) : result.e;
  };

  const getD1Value = () => {
    if (result?.d1 !== undefined && result?.d1 !== null) return result.d1;
    if (typeof result?.price === 'number' && typeof result?.ema9 === 'number') {
      return result.price - result.ema9;
    }
    return null;
  };

  const getD2Value = () => {
    if (result?.d2 !== undefined && result?.d2 !== null) return result.d2;
    if (typeof result?.ema9 === 'number' && typeof result?.ema26 === 'number') {
      return result.ema9 - result.ema26;
    }
    return null;
  };

  const getSignalBadge = (signal, signalType) => {
    const configs = {
      bullish: { color: 'success', icon: <ArrowUpwardIcon sx={{ fontSize: 16, mr: 0.5 }} />, label: signal },
      bearish: { color: 'error', icon: <ArrowDownwardIcon sx={{ fontSize: 16, mr: 0.5 }} />, label: signal },
      fresh_bullish: { color: 'info', icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} />, label: signal },
      fresh_bearish: { color: 'warning', icon: <BoltIcon sx={{ fontSize: 16, mr: 0.5 }} />, label: signal },
    };

    const config = configs[signalType] || { color: 'default', icon: null, label: signal || 'Error' };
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

  const formatISTDateTime = (timeValue) => {
    if (timeValue == null) return 'N/A';
    const unixSeconds =
      typeof timeValue === 'number'
        ? timeValue
        : Date.UTC(timeValue.year, (timeValue.month || 1) - 1, timeValue.day || 1) / 1000;
    if (!Number.isFinite(unixSeconds)) return 'N/A';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
      hour12: true,
    }).format(new Date(Number(unixSeconds) * 1000));
  };

  const formatISTTick = (timeValue) => {
    if (timeValue == null) return '';
    const unixSeconds =
      typeof timeValue === 'number'
        ? timeValue
        : Date.UTC(timeValue.year, (timeValue.month || 1) - 1, timeValue.day || 1) / 1000;
    if (!Number.isFinite(unixSeconds)) return '';

    const isIntraday = ['1D', '5D', '1M'].includes(chartInterval);
    const formatOptions = isIntraday
      ? { hour: '2-digit', minute: '2-digit', hour12: false }
      : { day: '2-digit', month: 'short' };

    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      ...formatOptions,
    }).format(new Date(unixSeconds * 1000));
  };

  const getStageColor = (stage) => {
    if (stage === 'Very Attractive' || stage === 'Attractive') return 'success';
    if (stage === 'Moderate') return 'info';
    if (stage === 'Risky') return 'warning';
    return 'error';
  };

  const getReturnPotentialColor = (returnPotential) => {
    if (returnPotential === 'Low' || returnPotential === 'Moderate') return 'warning';
    return 'success';
  };

  const getSignalAlert = () => {
    if (!result || result.status === 'error') return null;

    const { signal_type, signal, fast_period, slow_period } = result;
    const signalConfigs = {
      fresh_bullish: {
        severity: 'success',
        title: 'Fresh Bullish Crossover Detected!',
        message: `The Fast EMA (${fast_period}) has just crossed above the Slow EMA (${slow_period}). This indicates a potential bullish momentum shift. Consider this as a buying opportunity.`,
      },
      fresh_bearish: {
        severity: 'error',
        title: 'Fresh Bearish Crossover Detected!',
        message: `The Fast EMA (${fast_period}) has just crossed below the Slow EMA (${slow_period}). This indicates a potential bearish momentum shift. Consider this as a selling signal.`,
      },
      bullish: {
        severity: 'success',
        title: 'Bullish Signal Maintained',
        message: `The Fast EMA (${fast_period}) is above the Slow EMA (${slow_period}). The stock is in a bullish trend. Monitor for potential continuation.`,
      },
      bearish: {
        severity: 'error',
        title: 'Bearish Signal Maintained',
        message: `The Fast EMA (${fast_period}) is below the Slow EMA (${slow_period}). The stock is in a bearish trend. Monitor for potential continuation.`,
      },
    };

    const config = signalConfigs[signal_type];
    if (!config) return null;

    return (
      <Alert severity={config.severity} sx={{ mt: 2 }}>
        <AlertTitle sx={{ fontWeight: 600 }}>{config.title}</AlertTitle>
        {config.message}
      </Alert>
    );
  };

  // fetch autocomplete suggestions with simple in-memory cache
  useEffect(() => {
    if (!openAuto || !query || query.length < 2) return;
    const key = `${exchange}|${query.toLowerCase()}`;

    const cached = autoCacheRef.current.get(key);
    if (cached) {
      setOptions(cached);
      return;
    }

    let active = true;
    setAutoLoading(true);
    const run = async () => {
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}&exchange=${exchange}`);
        const data = await res.json();
        const quotes = Array.isArray(data?.quotes) ? data.quotes : [];
        autoCacheRef.current.set(key, quotes);
        if (active) setOptions(quotes);
      } catch (e) {
        if (active) setOptions([]);
      } finally {
        if (active) setAutoLoading(false);
      }
    };
    const t = setTimeout(run, 250);
    return () => { active = false; clearTimeout(t); };
  }, [openAuto, query, exchange]);

  // Chart: fetch OHLC and render lightweight-charts with EMA overlays and crossover markers
  useEffect(() => {
    let cleanup = () => {};
    let active = true;
    const run = async () => {
      if (!result || result.status === 'error' || !result.symbol) return;
      if (active) {
        setMtfTrend(null);
        setBreakoutData({ status: false });
        setTradeConfluence({
          tradeScore: null,
          grade: null,
          interpretation: '',
          scoreBreakdown: {},
          emaTrend: null,
          d1: null,
          d2: null,
        });
      }
      const sym = result.symbol; // includes .NS/.BO
      try {
        const selectedInterval = INTERVAL_OPTIONS.find((item) => item.value === chartInterval) || INTERVAL_OPTIONS[1];
        const now = Math.floor(Date.now() / 1000);
        let period1 = now - (selectedInterval.days || 30) * 86400;
        if (selectedInterval.mode === 'ytd') {
          const startOfYear = new Date();
          startOfYear.setMonth(0, 1);
          startOfYear.setHours(0, 0, 0, 0);
          period1 = Math.floor(startOfYear.getTime() / 1000);
        }
        if (selectedInterval.mode === 'all') {
          period1 = 0;
        }
        const period2 = now;
        const interval = selectedInterval.interval;
        const fetchChartData = async (fromTs, toTs) => {
          const histRes = await fetch(
            `${getApiBaseUrl()}/api/chart?symbol=${encodeURIComponent(sym)}&interval=${interval}&period1=${fromTs}&period2=${toTs}&includePrePost=true&events=div%7Csplit%7Cearn`
          );
          if (!histRes.ok) {
            throw new Error(`Chart API failed with status ${histRes.status}`);
          }
          return histRes.json();
        };

        let hist = await fetchChartData(period1, period2);
        let candles = Array.isArray(hist?.candles) ? hist.candles : [];

        // 1D + 1m can be empty on weekends/holidays; retry with a wider lookback.
        if (candles.length === 0 && chartInterval === '1D') {
          const fallbackPeriod1 = now - 5 * 86400;
          hist = await fetchChartData(fallbackPeriod1, period2);
          candles = Array.isArray(hist?.candles) ? hist.candles : [];
        }

        const supports = Array.isArray(hist?.supportLevels)
          ? hist.supportLevels.map((v) => Number(v)).filter(Number.isFinite)
          : [];
        const resistances = Array.isArray(hist?.resistanceLevels)
          ? hist.resistanceLevels.map((v) => Number(v)).filter(Number.isFinite)
          : [];
        const supportDistance = Number(hist?.distanceToSupportPercent);
        const resistanceDistance = Number(hist?.distanceToResistancePercent);
        const breakout = hist?.breakout && typeof hist.breakout === 'object'
          ? hist.breakout
          : { status: false };
        const scoreBreakdown = hist?.scoreBreakdown && typeof hist.scoreBreakdown === 'object'
          ? hist.scoreBreakdown
          : {};
        const tradeScore = Number(hist?.tradeScore);
        const d1 = Number(hist?.d1);
        const d2 = Number(hist?.d2);
        const chartMtf = hist?.multiTimeframeTrend && typeof hist.multiTimeframeTrend === 'object'
          ? hist.multiTimeframeTrend
          : {};
        const chartAlignmentScore = Number(hist?.alignmentScore);
        if (active) {
          setSupportLevels(supports);
          setResistanceLevels(resistances);
          setDistanceToSupportPercent(Number.isFinite(supportDistance) ? supportDistance : null);
          setDistanceToResistancePercent(Number.isFinite(resistanceDistance) ? resistanceDistance : null);
          setMtfTrend({
            multiTimeframeTrend: chartMtf,
            alignmentScore: Number.isFinite(chartAlignmentScore) ? chartAlignmentScore : 0,
          });
          setBreakoutData({
            status: breakout?.status === true,
            type: breakout?.type,
            levelBroken: Number.isFinite(Number(breakout?.levelBroken))
              ? Number(breakout.levelBroken)
              : null,
          });
          setTradeConfluence({
            tradeScore: Number.isFinite(tradeScore) ? tradeScore : null,
            grade: typeof hist?.grade === 'string' ? hist.grade : null,
            interpretation: typeof hist?.interpretation === 'string' ? hist.interpretation : '',
            scoreBreakdown,
            emaTrend: typeof hist?.emaTrend === 'string' ? hist.emaTrend : null,
            d1: Number.isFinite(d1) ? d1 : null,
            d2: Number.isFinite(d2) ? d2 : null,
          });
        }
        if (candles.length === 0) return;

        const LW = await loadLightweightCharts();
        lwRef.current = LW;
        const { createChart, CandlestickSeries, LineSeries, createSeriesMarkers } = LW;

        const container = chartContainerRef.current;
        if (!container) return;
        container.innerHTML = '';

        const chart = createChart(container, {
          width: container.clientWidth,
          height: 360,
          layout: {
            background: { color: '#ffffff' },
            textColor: '#111827',
          },
          localization: {
            locale: 'en-IN',
            timeFormatter: (time) => formatISTDateTime(time),
          },
          rightPriceScale: { borderVisible: false },
          timeScale: {
            borderVisible: false,
            timeVisible: true,
            secondsVisible: false,
            tickMarkFormatter: (time) => formatISTTick(time),
          },
        });

        const candleSeries = chart.addSeries(CandlestickSeries);
        const candleData = candles.map(c => ({
          time: c.time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));
        candleSeries.setData(candleData);
        chartTimeRangeRef.current = {
          from: candleData[0]?.time ?? null,
          to: candleData[candleData.length - 1]?.time ?? null,
        };

        chart.timeScale().fitContent();

        /* 🔥 FIXED RESIZE HANDLING */
        const closes = candles.map(c => ({ time: Number(c.time), value: Number(c.close) }));
        const computeEMA = (arr, period) => {
          const k = 2 / (period + 1);
          let emaPrev = 0;
          return arr.map((pt, i) => {
            const v = pt.value;
            emaPrev = i === 0 ? v : v * k + emaPrev * (1 - k);
            return { time: pt.time, value: emaPrev };
          });
        };

        const emaFastArr = computeEMA(closes, Number(fastPeriod || 9));
        const emaSlowArr = computeEMA(closes, Number(slowPeriod || 26));

        const ema9Series = chart.addSeries(LineSeries, { color: '#1976d2', lineWidth: 2 });
        const ema26Series = chart.addSeries(LineSeries, { color: '#9c27b0', lineWidth: 2 });
        ema9Series.setData(emaFastArr);
        ema26Series.setData(emaSlowArr);

        const markers = [];
        for (let i = 1; i < emaFastArr.length; i++) {
          const prevDiff = emaFastArr[i - 1].value - emaSlowArr[i - 1].value;
          const currDiff = emaFastArr[i].value - emaSlowArr[i].value;
          if (prevDiff <= 0 && currDiff > 0) {
            markers.push({ time: emaFastArr[i].time, position: 'belowBar', color: '#2e7d32', shape: 'arrowUp', text: 'Bullish X' });
          } else if (prevDiff >= 0 && currDiff < 0) {
            markers.push({ time: emaFastArr[i].time, position: 'aboveBar', color: '#c62828', shape: 'arrowDown', text: 'Bearish X' });
          }
        }
        if (typeof createSeriesMarkers === 'function') {
          createSeriesMarkers(candleSeries, markers);
        } else if (typeof candleSeries.setMarkers === 'function') {
          candleSeries.setMarkers(markers);
        }

        clearHorizontalLevels(chart);
        supports.forEach((level) => {
          drawHorizontalLevel(chart, level, '#2e7d32', true);
        });
        resistances.forEach((level) => {
          drawHorizontalLevel(chart, level, '#c62828', false);
        });

        chart.timeScale().fitContent();
        if (active) {
          const lastPoint = candles[candles.length - 1];
          setChartMeta({
            lastCandleIst: formatISTDateTime(lastPoint?.time),
            points: candles.length,
          });
        }
        const ro = new ResizeObserver(() => {
          if (container && container.clientWidth) {
            chart.applyOptions({ width: container.clientWidth });
          }
        });
        ro.observe(container);

        cleanup = () => {
          ro.disconnect();
          clearHorizontalLevels(chart);
          chart.remove();
          chartTimeRangeRef.current = { from: null, to: null };
        };
      } catch (e) {
        console.error('Chart render failed:', e);
      }
    };
    run();
    return () => {
      active = false;
      cleanup();
    };
  }, [result, fastPeriod, slowPeriod, chartInterval]);



  // Auto-analyze if a query param symbol is provided
  useEffect(() => {
    const sp = searchParams?.get('symbol');
    if (sp) {
      const base = sp.replace(/\.(NS|BO)$/i, '');
      setSymbol(base);
      setQuery(base);
      setExchange(sp.toUpperCase().endsWith('.BO') ? 'BSE' : 'NSE');
      analyzeSymbolWithSuffix(sp);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  console.log('SingleStock component rendered');
  return (
    <Box sx={{ px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1.5, md: 3 } }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 600 }}>
        <SearchIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
        Single Stock Screener
      </Typography>

      {/* Search Form Card */}
      <Card sx={{ mb: 4 }}>
        <Box sx={{ 
          background: 'linear-gradient(135deg, #0d6efd, #0a58ca)',
          color: 'white',
          py: 2,
          px: 3,
        }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            <SearchIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Analyze Stock
          </Typography>
        </Box>
        <CardContent>
          <form onSubmit={handleAnalyze}>
            <Grid container spacing={3} alignItems="flex-end">
               <Grid item xs={12} md={3}>
                <Autocomplete
                  fullWidth
                  open={openAuto}
                  onOpen={() => setOpenAuto(true)}
                  onClose={() => setOpenAuto(false)}
                  loading={autoLoading}
                  options={options}
                  noOptionsText={query && query.length >= 2 ? 'No matches' : 'Type at least 2 characters'}
                  isOptionEqualToValue={(opt, val) => (opt?.symbol || '') === (val?.symbol || '')}
                  getOptionLabel={(opt) => (typeof opt === 'string' ? opt : `${opt.symbol} — ${opt.name || ''}`)}
                  onInputChange={(_, value) => {
                    setQuery(value);
                  }}
                  onChange={(_, value) => {
                    if (value && value.symbol) {
                      setSymbol(value.symbol.replace(/\.(NS|BO)$/i, ''));
                      const isNSE = value.symbol.endsWith('.NS');
                      setExchange(isNSE ? 'NSE' : 'BSE');
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Search Stock (Yahoo)"
                      placeholder="e.g., TCS, RELIANCE, ICICIBANK"
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {autoLoading ? <CircularProgress color="inherit" size={16} /> : null}
                            <ToggleButtonGroup
                              value={exchange}
                              exclusive
                              onChange={(e, newExchange) => {
                                if (newExchange !== null) setExchange(newExchange);
                              }}
                              size="small"
                              sx={{
                                ml: 1,
                                '& .MuiToggleButton-root': {
                                  minWidth: 50,
                                  borderRadius: 0,
                                  borderLeft: '1px solid rgba(0, 0, 0, 0.12)',
                                  height: '100%',
                                },
                                '& .MuiToggleButton-root.Mui-selected': {
                                  backgroundColor: 'rgba(25, 118, 210, 0.1)',
                                  color: '#1976d2',
                                  '&:hover': {
                                    backgroundColor: 'rgba(25, 118, 210, 0.2)',
                                  },
                                },
                              }}
                            >
                              <ToggleButton value="NSE" type="button">NSE</ToggleButton>
                              <ToggleButton value="BSE" type="button">BSE</ToggleButton>
                            </ToggleButtonGroup>
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />
               </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Fast EMA Period"
                  type="number"
                  value={fastPeriod}
                  onChange={(e) => setFastPeriod(Number(e.target.value))}
                  inputProps={{ min: 1, max: 100 }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Slow EMA Period"
                  type="number"
                  value={slowPeriod}
                  onChange={(e) => setSlowPeriod(Number(e.target.value))}
                  inputProps={{ min: 1, max: 100 }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Weight D1"
                  type="number"
                  value={weightD1}
                  onChange={handleWeightD1Change}
                  inputProps={{ min: 0, max: 100 }}
                  helperText={`Auto Balanced. Total: ${weightD1 + weightD2}`}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Weight D2"
                  type="number"
                  value={weightD2}
                  onChange={handleWeightD2Change}
                  inputProps={{ min: 0, max: 100 }}
                  helperText={`Auto Balanced. Total: ${weightD1 + weightD2}`}
                />
              </Grid>
              <Grid item xs={12} md={1}>
                 <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={loading || weightD1 + weightD2 !== 100}
                  onClick={handleAnalyze}
                  sx={{ 
                    background: 'linear-gradient(135deg, #0d6efd, #0a58ca)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #0a58ca, #084298)',
                    },
                  }}
                >
                  {loading ? 'Analyzing...' : 'Analyze'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}

      {/* Results Section */}
      {result && result.status !== 'error' && (
        <Box
          sx={{
            animation: 'fadeIn 0.5s ease-in-out',
            borderRadius: 2,
            border: isStrongSetup ? '2px solid rgba(46, 125, 50, 0.65)' : '1px solid transparent',
            boxShadow: isStrongSetup ? '0 0 18px rgba(46, 125, 50, 0.35)' : undefined,
            backgroundColor: isWeakSetup ? 'rgba(255, 244, 229, 0.35)' : 'transparent',
            p: isStrongSetup || isWeakSetup ? 1.5 : 0,
            transition: 'all 0.2s ease',
          }}
        >
          {/* Result Header */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Grid container alignItems="center" justifyContent="space-between">
                <Grid item>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {result.symbol}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Last Updated: {result.last_update}
                  </Typography>
                </Grid>
                <Grid item>
                  {getSignalBadge(result.signal, result.signal_type)}
                </Grid>
              </Grid>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mt: 2 }}>
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel id="watchlist-group-label">Watchlist Group</InputLabel>
                  <Select
                    labelId="watchlist-group-label"
                    label="Watchlist Group"
                    value={watchlistGroupId}
                    onChange={(e) => setWatchlistGroupId(e.target.value)}
                  >
                    {watchlistState.groups.map((group) => (
                      <MenuItem key={group.id} value={group.id}>
                        {group.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  size="small"
                  label="New Group Name"
                  value={newWatchlistGroup}
                  onChange={(e) => setNewWatchlistGroup(e.target.value)}
                />
                <Button variant="outlined" onClick={handleCreateWatchlistGroup}>
                  Create Group
                </Button>
                <Button
                  variant="contained"
                  startIcon={<PlaylistAddIcon />}
                  onClick={handleAddToWatchlist}
                >
                  Add to Watchlist
                </Button>
              </Stack>
              {watchlistMessage && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {watchlistMessage}
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                Quick Insights
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
                <Chip
                  label={`Stage: ${result.stage || 'N/A'}`}
                  color={getStageColor(result.stage)}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label={`Return Potential: ${result.return_potential || 'N/A'}`}
                  color={getReturnPotentialColor(result.return_potential)}
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                <strong>Interpretation:</strong> {result.interpretation || 'No interpretation available.'}
              </Typography>
              <Grid container spacing={1}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Short-Term Risk</strong>
                  </Typography>
                  <Chip
                    size="small"
                    label={shortTermRisk?.label || 'N/A'}
                    sx={{
                      mb: 0.5,
                      fontWeight: 700,
                      color: '#fff',
                      backgroundColor: shortTermRisk?.color || '#6b7280',
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {shortTermRisk?.detail || 'N/A'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Long-Term Trend</strong>
                  </Typography>
                  <Chip
                    size="small"
                    label={longTermTrendView?.label || 'N/A'}
                    sx={{
                      mb: 0.5,
                      fontWeight: 700,
                      color: '#fff',
                      backgroundColor: longTermTrendView?.color || '#6b7280',
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {longTermTrendView?.detail || 'N/A'}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Price, EMA, and Score Stats */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Current Price
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#0d6efd' }}>
                    Rs. {formatNumber(result.price)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    EMA 9
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#198754' }}>
                    Rs. {formatNumber(result.ema9)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    EMA 26
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#dc3545' }}>
                    Rs. {formatNumber(result.ema26)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    D1 = Price - EMA 9
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {formatNumber(getD1Value())}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    D2 = EMA 9 - EMA 26
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {formatNumber(getD2Value())}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    D = (D1 + D2) / 2
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {formatNumber(result.d)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    E = Price / D
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#198754' }}>
                    {getEValue()}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} sm={4} md={3}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    W = (D1 x {weightD1} + D2 x {weightD2}) / 100
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#6f42c1' }}>
                    {formatNumber(result.w)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {mtfTrend && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  Multi-Timeframe Trend
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap', mb: 1 }}>
                  {Object.entries(mtfTrend.multiTimeframeTrend || {}).map(([tf, trend]) => (
                    <Chip
                      key={tf}
                      size="small"
                      label={`${tf}: ${trend === 'bullish' ? 'Bullish' : trend === 'bearish' ? 'Bearish' : 'N/A'}`}
                      color={trend === 'bullish' ? 'success' : trend === 'bearish' ? 'error' : 'default'}
                    />
                  ))}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Alignment Score: {(Number(mtfTrend.alignmentScore || 0) * 100).toFixed(0)}%
                </Typography>
              </CardContent>
            </Card>
          )}

          {(hasTradeScore || breakoutData?.status === true) && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                {breakoutData?.status === true && (
                  <Alert
                    severity={breakoutData?.type === 'bullish' ? 'success' : 'error'}
                    sx={{
                      mb: 2,
                      fontWeight: 600,
                      backgroundColor: breakoutData?.type === 'bullish' ? '#e8f5e9' : '#ffebee',
                      color: breakoutData?.type === 'bullish' ? '#1b5e20' : '#b71c1c',
                    }}
                  >
                    {breakoutData?.type === 'bullish'
                      ? `🔥 Bullish Breakout Above ${formatNumber(breakoutData?.levelBroken)}`
                      : `⚠ Bearish Breakdown Below ${formatNumber(breakoutData?.levelBroken)}`}
                  </Alert>
                )}

                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  Trade Confluence Score
                </Typography>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={12} md={5} lg={4}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                          {hasTradeScore ? tradeScoreValue : 'N/A'}
                          <Typography component="span" sx={{ fontSize: '1.1rem', ml: 0.5, color: 'text.secondary' }}>
                            /100
                          </Typography>
                        </Typography>
                        <Chip
                          size="small"
                          label={tradeConfluence.grade || 'N/A'}
                          color={getGradeColor(tradeConfluence.grade)}
                          sx={{ mt: 1, fontWeight: 700 }}
                        />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          {tradeConfluence.interpretation || 'No interpretation available'}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={7} lg={8}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                          Snapshot
                        </Typography>
                        <Stack spacing={0.75}>
                          <Typography variant="body2"><strong>Grade:</strong> {tradeConfluence.grade || 'N/A'}</Typography>
                          <Typography variant="body2"><strong>EMA Trend:</strong> {tradeConfluence.emaTrend || 'N/A'}</Typography>
                          <Typography variant="body2"><strong>Alignment:</strong> {Number.isFinite(alignmentScore) ? `${(alignmentScore * 100).toFixed(0)}%` : 'N/A'}</Typography>
                          <Typography variant="body2"><strong>Support:</strong> {formatLevels(supportLevels)}</Typography>
                          <Typography variant="body2"><strong>Resistance:</strong> {formatLevels(resistanceLevels)}</Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>

                {hasTradeScore && (
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                          Score Breakdown
                        </Typography>
                        <Stack spacing={1}>
                          <Typography variant="body2"><strong>EMA Trend:</strong> {tradeConfluence.emaTrend || 'N/A'}</Typography>
                          <Typography variant="body2"><strong>D1:</strong> {formatNumber(tradeConfluence.d1)}</Typography>
                          <Typography variant="body2"><strong>D2:</strong> {formatNumber(tradeConfluence.d2)}</Typography>
                        </Stack>
                        <Stack spacing={1.5} sx={{ mt: 2 }}>
                          {[
                            { key: 'emaTrend', label: 'EMA Trend', color: '#2e7d32' },
                            { key: 'multiTimeframeAlignment', label: 'Multi-Timeframe Alignment', color: '#1565c0' },
                            { key: 'distanceFromLevels', label: 'Distance From Levels', color: '#ef6c00' },
                            { key: 'd1d2Strength', label: 'D1/D2 Strength', color: '#6a1b9a' },
                            { key: 'breakoutStatus', label: 'Breakout Status', color: '#c62828' },
                          ].map((item) => {
                            const raw = Number(tradeConfluence?.scoreBreakdown?.[item.key]);
                            const score = Number.isFinite(raw) ? raw : 0;
                            const pct = Math.max(0, Math.min(100, (score / 20) * 100));
                            return (
                              <Box key={item.key}>
                                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                                  <Typography variant="body2">{item.label}</Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{score}/20</Typography>
                                </Stack>
                                <LinearProgress
                                  variant="determinate"
                                  value={pct}
                                  sx={{
                                    height: 8,
                                    borderRadius: 999,
                                    backgroundColor: 'rgba(0,0,0,0.08)',
                                    '& .MuiLinearProgress-bar': { backgroundColor: item.color },
                                  }}
                                />
                              </Box>
                            );
                          })}
                        </Stack>
                      </CardContent>
                    </Card>
                    </Grid>
                  </Grid>
                )}
              </CardContent>
            </Card>
          )}

          {/* Price Chart */}
          <Card sx={{ mb: 3 }}>
            <Box sx={{ background: 'linear-gradient(135deg, #111827, #0b1324)', color: 'white', py: 2, px: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Price Chart (Candlestick + EMA 9/26)
              </Typography>
            </Box>
            <CardContent>
              <Card variant="outlined" sx={{ mb: 2 }}>
                <CardContent sx={{ py: 1.5 }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexWrap: 'wrap' }}>
                    <Typography variant="body2">
                      <strong>Support:</strong> {formatLevels(supportLevels)}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Resistance:</strong> {formatLevels(resistanceLevels)}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Distance to Resistance:</strong> {formatPercent(distanceToResistancePercent)}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Distance to Support:</strong> {formatPercent(distanceToSupportPercent)}
                    </Typography>
                    {Number.isFinite(Number(distanceToResistancePercent)) && Number(distanceToResistancePercent) < 2 && (
                      <Chip size="small" color="warning" label="Near Resistance" />
                    )}
                    {Number.isFinite(Number(distanceToSupportPercent)) && Number(distanceToSupportPercent) < 2 && (
                      <Chip size="small" color="info" label="Near Support" />
                    )}
                  </Stack>
                </CardContent>
              </Card>

              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
                <TextField
                  select
                  size="small"
                  label="Chart Interval"
                  value={chartInterval}
                  onChange={(e) => setChartInterval(e.target.value)}
                  sx={{ minWidth: 160 }}
                >
                  {INTERVAL_OPTIONS.map((item) => (
                    <MenuItem key={item.value} value={item.value}>
                      {item.label}
                    </MenuItem>
                  ))}
                </TextField>
                <Alert severity="info" sx={{ py: 0 }}>
                  Timezone: IST (Asia/Kolkata) | Last Candle: {chartMeta.lastCandleIst || 'N/A'} | Points: {chartMeta.points}
                </Alert>
              </Stack>

              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <Box ref={chartContainerRef} sx={{ height: 360, width: '100%', bgcolor: 'white', borderRadius: 1 }} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardContent>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                        Chart Guide
                      </Typography>
                      <Stack spacing={1}>
                        <Typography variant="body2"><strong>Green Arrow:</strong> Fresh Bullish crossover (EMA fast crossed above EMA slow).</Typography>
                        <Typography variant="body2"><strong>Red Arrow:</strong> Fresh Bearish crossover (EMA fast crossed below EMA slow).</Typography>
                        <Typography variant="body2"><strong>Blue Line:</strong> Fast EMA ({fastPeriod}).</Typography>
                        <Typography variant="body2"><strong>Purple Line:</strong> Slow EMA ({slowPeriod}).</Typography>
                        <Typography variant="body2"><strong>Green Dashed:</strong> Support levels.</Typography>
                        <Typography variant="body2"><strong>Red Solid:</strong> Resistance levels.</Typography>
                        <Typography variant="body2"><strong>Candles:</strong> Price movement for selected interval.</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Tip: lower interval = more noise, higher interval = cleaner trend.
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Signal Interpretation */}
          <Card sx={{ mb: 3 }}>
            <Box sx={{ 
              background: 'linear-gradient(135deg, #6c757d, #5a6268)',
              color: 'white',
              py: 2,
              px: 3,
            }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Signal Analysis
              </Typography>
            </Box>
            <CardContent>
              {getSignalAlert()}
            </CardContent>
          </Card>

        </Box>
      )}

      {/* Quick Links */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            Quick Links
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              component={Link}
              href="/single-stock"
              variant="outlined"
              startIcon={<SearchIcon />}
              endIcon={<ArrowForwardIcon />}
            >
              Analyze Another Stock
            </Button>
            <Button
              component={Link}
              href="/multi-stock"
              variant="outlined"
              startIcon={<TrendingUpIcon />}
              endIcon={<ArrowForwardIcon />}
            >
              Scan Multiple Stocks
            </Button>
            <Button
              component={Link}
              href="/"
              variant="outlined"
              startIcon={<HomeIcon />}
            >
              Back to Dashboard
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </Box>
  );
}


