import { NextResponse } from 'next/server';

// Robust Yahoo Finance chart proxy (query2) with intraday fallbacks.
// Keeps Python backend unchanged. This route is used only by the Next.js frontend chart.
// Usage examples:
//  - /api/history?symbol=TCS.NS&interval=1m
//  - /api/history?symbol=TCS.NS&interval=1m&period1=...&period2=...&includePrePost=true&events=div%7Csplit%7Cearn

const YF_CHART_BASE = 'https://query2.finance.yahoo.com/v8/finance/chart/';
const INTRADAY = ['1m', '2m', '5m', '15m', '30m', '60m', '90m'];

function computeDefaultPeriods(interval) {
  const now = Math.floor(Date.now() / 1000);
  if (INTRADAY.includes(interval)) {
    const days = 3; // last 3 days for intraday
    return { period1: String(now - days * 86400), period2: String(now) };
  }
  // ~6 months for daily/longer
  const days = 180;
  return { period1: String(now - days * 86400), period2: String(now) };
}

async function fetchCandles({ symbol, interval, period1, period2, includePrePost, events, lang, region }) {
  const url = `${YF_CHART_BASE}${encodeURIComponent(symbol)}?` +
    `period1=${encodeURIComponent(period1)}` +
    `&period2=${encodeURIComponent(period2)}` +
    `&interval=${encodeURIComponent(interval)}` +
    `&includePrePost=${encodeURIComponent(includePrePost)}` +
    `&events=${encodeURIComponent(events)}` +
    `&lang=${encodeURIComponent(lang)}` +
    `&region=${encodeURIComponent(region)}` +
    `&source=cosaic`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://finance.yahoo.com/',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    return { candles: [], status: res.status, error: 'upstream not ok' };
  }

  let data;
  try {
    data = await res.json();
  } catch (e) {
    return { candles: [], status: 502, error: 'invalid json' };
  }

  const result = data?.chart?.result?.[0];
  const timestamps = result?.timestamp || [];
  const indicators = result?.indicators?.quote?.[0] || {};
  const candles = timestamps.map((t, i) => ({
    time: t,
    open: indicators.open?.[i] ?? null,
    high: indicators.high?.[i] ?? null,
    low: indicators.low?.[i] ?? null,
    close: indicators.close?.[i] ?? null,
    volume: indicators.volume?.[i] ?? null,
  })).filter(c => c.open != null && c.close != null && c.low != null && c.high != null);

  return { candles, status: 200 };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = (searchParams.get('symbol') || '').trim();
  if (!symbol) {
    return NextResponse.json({ error: 'symbol is required' }, { status: 400 });
  }

  const intervalReq = (searchParams.get('interval') || '1d').trim();
  let period1 = (searchParams.get('period1') || '').trim();
  let period2 = (searchParams.get('period2') || '').trim();
  const includePrePost = (searchParams.get('includePrePost') ?? 'true').toString();
  const events = (searchParams.get('events') || 'div|split|earn');
  const lang = (searchParams.get('lang') || 'en-US');
  const region = (searchParams.get('region') || 'US');

  // Defaults for missing periods
  if (!period1 || !period2) {
    const d = computeDefaultPeriods(intervalReq);
    period1 = d.period1;
    period2 = d.period2;
  }

  try {
    // 1) Try requested interval
    let usedInterval = intervalReq;
    let { candles } = await fetchCandles({ symbol, interval: usedInterval, period1, period2, includePrePost, events, lang, region });

    // 2) If intraday and empty, try 5m then 15m
    if (candles.length === 0 && INTRADAY.includes(intervalReq)) {
      for (const alt of ['5m', '15m']) {
        const altResp = await fetchCandles({ symbol, interval: alt, period1, period2, includePrePost, events, lang, region });
        if (altResp.candles.length > 0) {
          usedInterval = alt;
          candles = altResp.candles;
          break;
        }
      }
    }

    // 3) If still empty, fallback to 1d (recompute periods for a longer window)
    if (candles.length === 0) {
      const d = computeDefaultPeriods('1d');
      const daily = await fetchCandles({ symbol, interval: '1d', period1: d.period1, period2: d.period2, includePrePost, events, lang, region });
      if (daily.candles.length > 0) {
        usedInterval = '1d';
        candles = daily.candles;
      }
    }

    return NextResponse.json({ symbol, requestedInterval: intervalReq, usedInterval, period1: Number(period1), period2: Number(period2), candles });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch history', detail: err?.message || String(err) }, { status: 500 });
  }
}
