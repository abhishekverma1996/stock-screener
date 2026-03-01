import { NextResponse } from 'next/server';

// Yahoo Finance search endpoint
const YF_SEARCH_URL = 'https://query2.finance.yahoo.com/v1/finance/search';

async function fetchYahooQuotes(query, quotesCount) {
  const url = `${YF_SEARCH_URL}?q=${encodeURIComponent(query)}&quotesCount=${quotesCount}&newsCount=0`;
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
    throw new Error('Upstream error');
  }

  const data = await res.json();
  return Array.isArray(data?.quotes) ? data.quotes : [];
}

function mapIndianEquities(quotes) {
  return quotes
    .filter((q) => !!q?.symbol && (q?.quoteType === 'EQUITY' || q?.quoteType === 'MUTUALFUND' || !q?.quoteType))
    .map((q) => ({
      symbol: q.symbol,
      name: q.shortname || q.longname || q.symbol,
      exch: (q.exch || q.exchange || '').toUpperCase(),
      exchDisp: q.exchDisp || q.exchangeDisp || '',
      type: q.quoteType || 'EQUITY',
    }))
    .filter((item) => item.symbol.endsWith('.NS') || item.symbol.endsWith('.BO'));
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const exchange = (searchParams.get('exchange') || '').toUpperCase(); // 'NSE' | 'BSE' | ''
  const quotesCount = Number(searchParams.get('limit') || 15);

  if (!q) {
    return NextResponse.json({ quotes: [] });
  }

  try {
    const normalizedQ = q.toUpperCase();
    const hasSuffix = normalizedQ.endsWith('.NS') || normalizedQ.endsWith('.BO');
    const baseQ = normalizedQ.replace(/\.(NS|BO)$/i, '');

    const extraQueries = [];
    if (!hasSuffix) {
      if (exchange === 'NSE') {
        extraQueries.push(`${baseQ}.NS`);
      } else if (exchange === 'BSE') {
        extraQueries.push(`${baseQ}.BO`);
      } else {
        extraQueries.push(`${baseQ}.NS`, `${baseQ}.BO`);
      }
    }

    const queryList = [q, ...extraQueries];
    const allQuoteChunks = await Promise.all(
      queryList.map((queryItem) => fetchYahooQuotes(queryItem, Math.max(quotesCount, 20)))
    );
    const mapped = mapIndianEquities(allQuoteChunks.flat());

    // Optional filter by selected exchange
    const filtered = mapped.filter((item) => {
      if (exchange === 'NSE') return item.symbol.endsWith('.NS');
      if (exchange === 'BSE') return item.symbol.endsWith('.BO');
      return true;
    });

    // De-duplicate by symbol
    const unique = [];
    const seen = new Set();
    for (const it of filtered) {
      if (!seen.has(it.symbol)) {
        seen.add(it.symbol);
        unique.push(it);
      }
    }

    // Prioritize exact/prefix symbol matches so typing "bel" shows "BEL.NS" quickly.
    const ranked = unique.sort((a, b) => {
      const aSym = (a.symbol || '').toUpperCase();
      const bSym = (b.symbol || '').toUpperCase();
      const aBase = aSym.replace(/\.(NS|BO)$/i, '');
      const bBase = bSym.replace(/\.(NS|BO)$/i, '');
      const aName = (a.name || '').toUpperCase();
      const bName = (b.name || '').toUpperCase();

      const score = (sym, base, name) => {
        if (sym === normalizedQ) return 1000;
        if (base === baseQ) return 900;
        if (sym.startsWith(normalizedQ)) return 800;
        if (base.startsWith(baseQ)) return 700;
        if (name.startsWith(baseQ)) return 600;
        if (name.includes(baseQ)) return 500;
        return 0;
      };

      return score(bSym, bBase, bName) - score(aSym, aBase, aName);
    });

    return NextResponse.json({ quotes: ranked.slice(0, quotesCount) });
  } catch (err) {
    return NextResponse.json({ quotes: [], error: 'Failed to fetch suggestions' }, { status: 500 });
  }
}
