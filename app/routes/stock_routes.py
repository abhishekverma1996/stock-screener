"""
Stock Routes Module

This module defines all the API routes for the stock screener application.
"""

from fastapi import APIRouter, Query
from typing import Optional, Dict, Any, List
import sys
import os
import httpx
import time
import yfinance as yf
import pandas as pd

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.services.stock_service import (
    analyze_stock_signal,
    scan_multiple_stocks,
    get_dashboard_stats,
    NIFTY_50_SYMBOLS,
    SENSEX_30_SYMBOLS,
    BSE_SYMBOLS,
    fetch_bse_stock_data,
    calculate_bullish_investment_score,
    resolve_yahoo_symbol
)

router = APIRouter()

@router.get("/api/scan-stocks")
async def scan_stocks_api(fast_period: int = 9, slow_period: int = 26, 
                          weight_d1: float = 50, weight_d2: float = 50):

    results = scan_multiple_stocks(
        NIFTY_50_SYMBOLS,
        fast_period,
        slow_period,
        weight_d1,
        weight_d2
    )

    stats = get_dashboard_stats(results)

    return {
        "results": results,
        "stats": stats
    }


@router.get("/api/analyze/{symbol}")
async def analyze_stock_api(symbol: str, fast_period: int = 9, slow_period: int = 26,
                          weight_d1: float = 50, weight_d2: float = 50):
    """API endpoint to analyze a single stock (JSON response)."""
    # Only add suffix if not already present
    if not (symbol.endswith(".NS") or symbol.endswith(".BO")):
        # Default to NSE if no exchange specified
        symbol = f"{symbol}.NS"
    
    result = analyze_stock_signal(symbol, fast_period, slow_period, 
                                weight_d1=weight_d1, weight_d2=weight_d2)
    return result


@router.get("/api/scan")
async def scan_stocks_api(fast_period: int = 9, slow_period: int = 26,
                          weight_d1: float = 50, weight_d2: float = 50):
    """API endpoint to scan multiple stocks (JSON response)."""
    results = scan_multiple_stocks(NIFTY_50_SYMBOLS, fast_period, slow_period,
                                weight_d1=weight_d1, weight_d2=weight_d2)
    stats = get_dashboard_stats(results)
    
    return {
        "stats": stats,
        "results": results
    }


@router.get("/api/dashboard")
async def dashboard_api():
    """API endpoint to get dashboard stats."""
    results = scan_multiple_stocks(NIFTY_50_SYMBOLS)
    stats = get_dashboard_stats(results)
    return stats


@router.get("/api/nifty50")
async def get_nifty50():
    """API endpoint to get Nifty 50 symbols."""
    return {
        "symbols": NIFTY_50_SYMBOLS
    }


# UI removed: Next.js handles BSE UI


# UI removed: Use JSON endpoints instead


@router.get("/api/bse")
async def get_bse_api():
    """API endpoint to get BSE symbols."""
    return {
        "symbols": BSE_SYMBOLS
    }


@router.get("/api/scan-sensex30")
def scan_sensex30(fast_period: int = 9, slow_period: int = 26,
                 weight_d1: float = 50, weight_d2: float = 50):
    results = scan_multiple_stocks(
        SENSEX_30_SYMBOLS,
        fast_period,
        slow_period,
        weight_d1,
        weight_d2
    )
    stats = get_dashboard_stats(results)

    return {
        "results": results,
        "stats": stats
    }



@router.get("/api/investment-ratio")
async def calculate_investment_ratio_api(
    symbol: str,
    exchange: str = "NSE",
    slow_period: int = 26
):
    """
    API endpoint to calculate Bullish Investment Score for a stock.
    
    Formula:
    - D1 = Price - EMA9
    - D2 = EMA9 - EMA26
    - D = (D1 + D2) / 2
    - E = Price / D
    
    Interpretation:
    - Higher E → More Dangerous
    - Lower E → Better Entry
    """
    # Add appropriate suffix based on exchange
    if exchange.upper() == "BSE":
        if not symbol.endswith(".BO"):
            symbol = f"{symbol}.BO"
    else:
        if not symbol.endswith(".NS"):
            symbol = f"{symbol}.NS"
    
    result = analyze_stock_signal(symbol, slow_period=slow_period)
    
    if result.get("status") == "success":
        score_data = {
            "symbol": symbol,
            "price": result["current_price"],
            "ema9": result["ema_fast"],
            "ema26": result["ema_slow"],
            "d1": result.get("d1"),
            "d2": result.get("d2"),
            "d": result.get("d"),
            "e": result.get("investment_ratio"),
            "stage": result.get("stage"),
            "interpretation": result.get("interpretation"),
            "is_applicable": result.get("is_applicable", False)
        }
        return score_data
    else:
        return result


# ========================================
# New Endpoints (Financial Engine)
# ========================================

import asyncio


@router.get("/analyze/{query}")
async def analyze_by_query(query: str, fast_period: int = 9, slow_period: int = 26,
                          weight_d1: float = 50, weight_d2: float = 50):
    """
    Analyze a stock by company name or ticker symbol.
    
    Automatically resolves the symbol using Yahoo Finance Search API.
    
    Returns:
        {
            symbol,
            price,
            ema9,
            ema26,
            d,
            e,
            signal,
            stage
        }
    """
    # Resolve the symbol first
    resolution = await resolve_yahoo_symbol(query)
    
    if resolution.get("status") != "success":
        return {
            "error": resolution.get("error", "Symbol resolution failed"),
            "status": "error"
        }
    
    symbol = resolution["symbol"]
    
    # Analyze the stock
    result = analyze_stock_signal(symbol, fast_period, slow_period, 
                                weight_d1=weight_d1, weight_d2=weight_d2)
    
    if result.get("status") == "success":
        return {
            "symbol": result["symbol"],
            "price": result["price"],
            "current_price": result["price"],
            "ema9": result["ema9"],
            "ema26": result["ema26"],
            "ema_fast": result["ema9"],
            "ema_slow": result["ema26"],
            "fast_period": result["fast_period"],
            "slow_period": result["slow_period"],
            "d1": result.get("d1"),
            "d2": result.get("d2"),
            "d": result.get("d"),
            "e": result.get("e"),
            "investment_ratio": result.get("e"),
            "w": result.get("w"),
            "signal": result["signal"],
            "signal_type": result.get("signal_type"),
            "stage": result.get("stage"),
            "interpretation": result.get("interpretation"),
            "is_applicable": result.get("is_applicable", False),
            "last_update": result.get("last_update"),
            "status": "success"
        }
    else:
        return result


@router.get("/scan/nifty50")
async def scan_nifty50(fast_period: int = 9, slow_period: int = 26,
                      weight_d1: float = 50, weight_d2: float = 50):
    """
    Scan NIFTY 50 stocks and return only bullish stocks.
    
    Results are sorted by E value (lowest E first = better entry).
    
    Returns:
        {
            count,
            results: [bullish stocks sorted by E]
        }
    """
    results = scan_multiple_stocks(NIFTY_50_SYMBOLS, fast_period, slow_period,
                                weight_d1=weight_d1, weight_d2=weight_d2)
    
    # Filter only bullish stocks (including fresh bullish)
    bullish_stocks = [
        r for r in results 
        if r.get("status") == "success" 
        and r.get("signal_type") in ["bullish", "fresh_bullish"]
    ]
    
    # Sort by E (lowest E first = better entry)
    bullish_stocks.sort(
    key=lambda x: x.get("investment_ratio", float('inf'))
    if x.get("investment_ratio") is not None
    else float('inf')
    )

    
    return {
        "count": len(bullish_stocks),
        "results": bullish_stocks
    }


@router.get("/scan/sensex30")
async def scan_sensex30(fast_period: int = 9, slow_period: int = 26,
                      weight_d1: float = 50, weight_d2: float = 50):
    """
    Scan SENSEX 30 stocks and return only bullish stocks.
    
    Results are sorted by E value (lowest E first = better entry).
    
    Returns:
        {
            count,
            results: [bullish stocks sorted by E]
        }
    """
    results = scan_multiple_stocks(SENSEX_30_SYMBOLS, fast_period, slow_period,
                                weight_d1=weight_d1, weight_d2=weight_d2)
    
    # Filter only bullish stocks (including fresh bullish)
    bullish_stocks = [
        r for r in results 
        if r.get("status") == "success" 
        and r.get("signal_type") in ["bullish", "fresh_bullish"]
    ]
    
    # Sort by E (lowest E first = better entry)
    bullish_stocks.sort(
    key=lambda x: x.get("investment_ratio", float('inf'))
    if x.get("investment_ratio") is not None
    else float('inf')
    )

    
    return {
        "count": len(bullish_stocks),
        "results": bullish_stocks
    }

INTRADAY_INTERVALS = {"1m", "2m", "5m", "15m", "30m", "60m", "90m"}


def _compute_default_periods(interval: str):
    now = int(time.time())
    if interval in INTRADAY_INTERVALS:
        days = 3
        return str(now - days * 86400), str(now)
    days = 180
    return str(now - days * 86400), str(now)


def calculate_support_resistance(
    df: pd.DataFrame,
    lookback: int = 100,
    cluster_threshold_pct: float = 0.005,
) -> dict:
    """
    Calculate nearest support/resistance levels from OHLC using swing points.

    Swing high: High[i] > High[i-1] and High[i] > High[i+1]
    Swing low:  Low[i]  < Low[i-1]  and Low[i]  < Low[i+1]
    """
    if df is None or df.empty:
        return {
            "supportLevels": [],
            "resistanceLevels": [],
            "distanceToSupportPercent": None,
            "distanceToResistancePercent": None,
        }

    required_cols = {"high", "low", "close"}
    if not required_cols.issubset(set(df.columns)):
        return {
            "supportLevels": [],
            "resistanceLevels": [],
            "distanceToSupportPercent": None,
            "distanceToResistancePercent": None,
        }

    window_size = max(50, min(lookback, 100))
    ohlc = df.tail(window_size).copy()
    ohlc["high"] = pd.to_numeric(ohlc["high"], errors="coerce")
    ohlc["low"] = pd.to_numeric(ohlc["low"], errors="coerce")
    ohlc["close"] = pd.to_numeric(ohlc["close"], errors="coerce")
    ohlc = ohlc.dropna(subset=["high", "low", "close"]).reset_index(drop=True)

    if len(ohlc) < 3:
        return {
            "supportLevels": [],
            "resistanceLevels": [],
            "distanceToSupportPercent": None,
            "distanceToResistancePercent": None,
        }

    current_price = float(ohlc["close"].iloc[-1])
    if current_price <= 0:
        return {
            "supportLevels": [],
            "resistanceLevels": [],
            "distanceToSupportPercent": None,
            "distanceToResistancePercent": None,
        }

    highs = ohlc["high"].tolist()
    lows = ohlc["low"].tolist()

    swing_highs = []
    swing_lows = []
    for i in range(1, len(ohlc) - 1):
        if highs[i] > highs[i - 1] and highs[i] > highs[i + 1]:
            swing_highs.append(float(highs[i]))
        if lows[i] < lows[i - 1] and lows[i] < lows[i + 1]:
            swing_lows.append(float(lows[i]))

    def _cluster_levels(levels: list) -> list:
        if not levels:
            return []
        levels_sorted = sorted(levels)
        clusters = [[levels_sorted[0]]]
        for lvl in levels_sorted[1:]:
            ref = sum(clusters[-1]) / len(clusters[-1])
            if abs(lvl - ref) / ref <= cluster_threshold_pct:
                clusters[-1].append(lvl)
            else:
                clusters.append([lvl])
        return [sum(cluster) / len(cluster) for cluster in clusters]

    clustered_supports = _cluster_levels(swing_lows)
    clustered_resistances = _cluster_levels(swing_highs)

    supports = [lvl for lvl in clustered_supports if lvl < current_price]
    resistances = [lvl for lvl in clustered_resistances if lvl > current_price]

    supports.sort(reverse=True)
    resistances.sort()

    nearest_supports = [round(x, 2) for x in supports[:2]]
    nearest_resistances = [round(x, 2) for x in resistances[:2]]

    nearest_support = supports[0] if supports else None
    nearest_resistance = resistances[0] if resistances else None

    distance_to_support = (
        round(((current_price - nearest_support) / current_price) * 100, 2)
        if nearest_support is not None
        else None
    )
    distance_to_resistance = (
        round(((nearest_resistance - current_price) / current_price) * 100, 2)
        if nearest_resistance is not None
        else None
    )

    return {
        "supportLevels": nearest_supports,
        "resistanceLevels": nearest_resistances,
        "distanceToSupportPercent": distance_to_support,
        "distanceToResistancePercent": distance_to_resistance,
    }


def detect_breakout(
    df: pd.DataFrame,
    support_levels: List[float],
    resistance_levels: List[float],
    volume_multiplier: float = 1.5,
    volume_lookback: int = 20,
) -> Dict[str, Any]:
    """
    Detect bullish breakout / bearish breakdown using nearest S/R and volume confirmation.
    """
    if df is None or df.empty or len(df) < 2:
        return {"status": False}

    required_cols = {"close", "volume"}
    if not required_cols.issubset(set(df.columns)):
        return {"status": False}

    closes = pd.to_numeric(df["close"], errors="coerce").dropna()
    if len(closes) < 2:
        return {"status": False}

    current_close = float(closes.iloc[-1])
    previous_close = float(closes.iloc[-2])

    volumes = pd.to_numeric(df["volume"], errors="coerce").dropna()
    current_volume = float(volumes.iloc[-1]) if not volumes.empty else None

    avg_volume = None
    if len(volumes) >= volume_lookback + 1:
        avg_volume = float(volumes.iloc[-(volume_lookback + 1):-1].mean())
    elif len(volumes) >= volume_lookback:
        avg_volume = float(volumes.iloc[-volume_lookback:].mean())

    has_volume_confirmation = (
        current_volume is not None
        and avg_volume is not None
        and avg_volume > 0
        and current_volume > (volume_multiplier * avg_volume)
    )
    if not has_volume_confirmation:
        return {"status": False}

    nearest_resistance = resistance_levels[0] if resistance_levels else None
    nearest_support = support_levels[0] if support_levels else None

    if nearest_resistance is not None:
        if current_close > nearest_resistance and previous_close <= nearest_resistance:
            return {
                "status": True,
                "type": "bullish",
                "levelBroken": round(float(nearest_resistance), 2),
            }

    if nearest_support is not None:
        if current_close < nearest_support and previous_close >= nearest_support:
            return {
                "status": True,
                "type": "bearish",
                "levelBroken": round(float(nearest_support), 2),
            }

    return {"status": False}


def _ema_trend_and_strength(df: pd.DataFrame) -> Dict[str, Any]:
    if df is None or df.empty:
        return {"trend": "no_data", "ema9": None, "ema26": None, "d1": None, "d2": None}

    closes = pd.to_numeric(df["close"], errors="coerce").dropna()
    if closes.empty:
        return {"trend": "no_data", "ema9": None, "ema26": None, "d1": None, "d2": None}

    ema9 = float(closes.ewm(span=9, adjust=False).mean().iloc[-1])
    ema26 = float(closes.ewm(span=26, adjust=False).mean().iloc[-1])
    current_close = float(closes.iloc[-1])
    d1 = current_close - ema9
    d2 = ema9 - ema26
    trend = "bullish" if ema9 > ema26 else "bearish"

    return {
        "trend": trend,
        "ema9": ema9,
        "ema26": ema26,
        "d1": d1,
        "d2": d2,
    }


def _get_grade(score: int) -> str:
    if score >= 80:
        return "A"
    if score >= 60:
        return "B"
    if score >= 40:
        return "C"
    return "Weak"


def _get_trade_interpretation(score: int) -> str:
    if score >= 80:
        return "High probability setup"
    if score >= 60:
        return "Good setup with favorable confluence"
    if score >= 40:
        return "Moderate setup, confirmation advised"
    return "Weak setup, risk is elevated"


async def _fetch_interval_trend(
    client: httpx.AsyncClient,
    symbol: str,
    interval: str,
    days: int,
) -> str:
    now = int(time.time())
    period1 = str(now - days * 86400)
    period2 = str(now)

    url = (
        f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"
        f"?period1={period1}&period2={period2}&interval={interval}"
        f"&includePrePost=true&events=div%7Csplit%7Cearn"
        f"&lang=en-US&region=US&source=cosaic"
    )

    try:
        resp = await client.get(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
        if resp.status_code != 200:
            return "no_data"
        payload = resp.json()
        result = payload.get("chart", {}).get("result", [{}])[0]
        timestamps = result.get("timestamp", [])
        quote = result.get("indicators", {}).get("quote", [{}])[0]
        closes = quote.get("close", [])
        n = min(len(timestamps), len(closes))
        if n == 0:
            return "no_data"
        series = pd.to_numeric(pd.Series(closes[:n]), errors="coerce").dropna()
        if series.empty:
            return "no_data"
        ema9 = float(series.ewm(span=9, adjust=False).mean().iloc[-1])
        ema26 = float(series.ewm(span=26, adjust=False).mean().iloc[-1])
        return "bullish" if ema9 > ema26 else "bearish"
    except Exception:
        return "no_data"


async def _calculate_multi_timeframe_alignment(
    client: httpx.AsyncClient,
    symbol: str,
) -> Dict[str, Any]:
    """
    Multi-timeframe EMA trend alignment for confluence scoring.
    """
    timeframes = {
        "15m": {"interval": "15m", "days": 60},
        "1h": {"interval": "60m", "days": 60},
        "1d": {"interval": "1d", "days": 90},
        "1w": {"interval": "1wk", "days": 365},
    }

    labels = list(timeframes.keys())
    tasks = [
        _fetch_interval_trend(client, symbol, timeframes[label]["interval"], timeframes[label]["days"])
        for label in labels
    ]
    trends = await asyncio.gather(*tasks)
    trend_map = {label: trends[idx] for idx, label in enumerate(labels)}

    bullish_count = sum(1 for t in trends if t == "bullish")
    valid_count = sum(1 for t in trends if t in {"bullish", "bearish"})
    alignment_ratio = (bullish_count / valid_count) if valid_count > 0 else 0.0

    return {
        "multiTimeframeTrend": trend_map,
        "alignmentRatio": alignment_ratio,
    }


def calculate_trade_confluence_score(
    df: pd.DataFrame,
    sr_data: Dict[str, Any],
    breakout: Dict[str, Any],
    mtf_alignment_ratio: float,
) -> Dict[str, Any]:
    """
    Build a 0-100 confluence score using five weighted factors (20 each).
    """
    ema_info = _ema_trend_and_strength(df)

    # 1) EMA trend (20)
    ema_score = 20 if ema_info["trend"] == "bullish" else 0

    # 2) Multi-timeframe alignment (20)
    mtf_score = int(round(max(0.0, min(1.0, mtf_alignment_ratio)) * 20))

    # 3) Distance from support/resistance (20)
    dist_support = sr_data.get("distanceToSupportPercent")
    dist_resistance = sr_data.get("distanceToResistancePercent")
    distance_score = 0
    if dist_support is not None and dist_resistance is not None:
        if dist_support <= 2 and dist_resistance >= 4:
            distance_score = 20
        elif dist_support <= 3 and dist_resistance >= 3:
            distance_score = 16
        elif dist_support <= 4 and dist_resistance >= 2:
            distance_score = 12
        elif dist_support <= 6:
            distance_score = 8
        else:
            distance_score = 4
    elif dist_support is not None:
        distance_score = 12 if dist_support <= 3 else 6
    elif dist_resistance is not None:
        distance_score = 6 if dist_resistance >= 3 else 2

    # 4) D1/D2 strength (20)
    d1 = ema_info.get("d1")
    d2 = ema_info.get("d2")
    d_score = 0
    if d1 is not None and d2 is not None:
        if d1 > 0 and d2 > 0:
            d_score = 20
        elif d1 > 0 or d2 > 0:
            d_score = 10

    # 5) Breakout status (20)
    breakout_score = 0
    if breakout.get("status") is True:
        breakout_score = 20 if breakout.get("type") == "bullish" else 0
    else:
        breakout_score = 8

    total_score = int(max(0, min(100, ema_score + mtf_score + distance_score + d_score + breakout_score)))
    return {
        "tradeScore": total_score,
        "grade": _get_grade(total_score),
        "interpretation": _get_trade_interpretation(total_score),
        "scoreBreakdown": {
            "emaTrend": ema_score,
            "multiTimeframeAlignment": mtf_score,
            "distanceFromLevels": distance_score,
            "d1d2Strength": d_score,
            "breakoutStatus": breakout_score,
        },
        "emaTrend": ema_info["trend"],
        "d1": round(float(d1), 2) if d1 is not None else None,
        "d2": round(float(d2), 2) if d2 is not None else None,
    }


@router.get("/api/chart")
async def get_chart(
    symbol: str,
    interval: str = "5d",
    period1: Optional[str] = None,
    period2: Optional[str] = None,
    ):
    if not symbol:
        return {"error": "symbol is required"}

    p1 = period1
    p2 = period2

    if not p1 or not p2:
        p1, p2 = _compute_default_periods(interval)

    url = (
        f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"
        f"?period1={p1}&period2={p2}&interval={interval}"
        f"&includePrePost=true&events=div%7Csplit%7Cearn"
        f"&lang=en-US&region=US&source=cosaic"
    )

    headers = {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json",
    }

    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.get(url, headers=headers)

        if resp.status_code != 200:
            return {"error": "Yahoo API failed", "status": resp.status_code}

        data = resp.json()

        result = data.get("chart", {}).get("result", [{}])[0]
        timestamps = result.get("timestamp", [])
        indicators = result.get("indicators", {}).get("quote", [{}])[0]

        candles = []

        opens = indicators.get("open", [])
        highs = indicators.get("high", [])
        lows = indicators.get("low", [])
        closes = indicators.get("close", [])
        volumes = indicators.get("volume", [])
        candle_len = min(len(timestamps), len(opens), len(highs), len(lows), len(closes))

        for i in range(candle_len):
            t = timestamps[i]
            o = opens[i]
            h = highs[i]
            l = lows[i]
            c = closes[i]
            v = volumes[i] if i < len(volumes) else None

            if None not in (o, h, l, c):
                candles.append({
                    "time": t,
                    "open": o,
                    "high": h,
                    "low": l,
                    "close": c,
                    "volume": v,
                })

        ohlc_df = pd.DataFrame(candles)
        sr_data = calculate_support_resistance(ohlc_df)
        breakout = detect_breakout(
            ohlc_df,
            support_levels=sr_data.get("supportLevels", []),
            resistance_levels=sr_data.get("resistanceLevels", []),
        )
        mtf_data = await _calculate_multi_timeframe_alignment(client, symbol)
        confluence = calculate_trade_confluence_score(
            ohlc_df,
            sr_data=sr_data,
            breakout=breakout,
            mtf_alignment_ratio=mtf_data.get("alignmentRatio", 0.0),
        )

    return {
        "symbol": symbol,
        "interval": interval,
        "period1": int(p1),
        "period2": int(p2),
        "candles": candles,
        **sr_data,
        "breakout": breakout,
        "multiTimeframeTrend": mtf_data.get("multiTimeframeTrend", {}),
        "alignmentScore": round(float(mtf_data.get("alignmentRatio", 0.0)), 2),
        **confluence,
    }


def _calculate_ema_trend(df: pd.DataFrame) -> str:
    if df is None or df.empty:
        return "no_data"

    close_data = None
    if isinstance(df.columns, pd.MultiIndex):
        if "Close" not in df.columns.get_level_values(0):
            return "no_data"
        close_data = df.xs("Close", axis=1, level=0)
        if isinstance(close_data, pd.DataFrame):
            close_data = close_data.iloc[:, 0]
    else:
        close_data = df.get("Close")

    if close_data is None:
        return "no_data"

    closes = pd.to_numeric(close_data, errors="coerce").dropna()
    if closes.empty:
        return "no_data"

    ema9 = closes.ewm(span=9, adjust=False).mean().iloc[-1]
    ema26 = closes.ewm(span=26, adjust=False).mean().iloc[-1]
    return "bullish" if ema9 > ema26 else "bearish"


@router.get("/api/multi-timeframe")
async def multi_timeframe(symbol: str):
    if not symbol:
        return {"error": "symbol is required", "status": "error"}

    timeframes = {
        "15m": {"interval": "15m", "period": "60d"},
        "1h": {"interval": "60m", "period": "60d"},
        "1d": {"interval": "1d", "period": "3mo"},
        "1w": {"interval": "1wk", "period": "1y"},
    }

    result = {}
    bullish_count = 0

    for label, config in timeframes.items():
        try:
            df = yf.download(
                symbol,
                interval=config["interval"],
                period=config["period"],
                auto_adjust=False,
                progress=False,
                threads=False,
            )
            trend = _calculate_ema_trend(df)
        except Exception:
            trend = "no_data"

        result[label] = trend
        if trend == "bullish":
            bullish_count += 1

    alignment_score = bullish_count / len(timeframes)

    return {
        "symbol": symbol,
        "multiTimeframeTrend": result,
        "alignmentScore": alignment_score,
    }
