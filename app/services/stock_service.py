"""
Stock Service Module

This module handles all stock data fetching and EMA calculations.
"""

import yfinance as yf
import pandas as pd
import httpx
from typing import Optional, Dict, Any, List
from datetime import datetime


# Nifty 50 stock symbols (NSE - National Stock Exchange)
NIFTY_50_SYMBOLS = [
    "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "ICICIBANK.NS", "SBIN.NS",
    "BAJFINANCE.NS", "HCLTECH.NS", "BHARTIARTL.NS", "MARUTI.NS", "TITAN.NS",
    "SUNPHARMA.NS", "BAJAJ-AUTO.NS", "WIPRO.NS", "ULTRACEMCO.NS", "ASIANPAINT.NS",
    "NESTLEIND.NS", "TECHM.NS", "HINDUNILVR.NS", "LT.NS", "POWERGRID.NS",
    "NTPC.NS", "COALINDIA.NS", "GRASIM.NS", "JSWSTEEL.NS", "TATASTEEL.NS",
    "HEROMOTOCO.NS", "CIPLA.NS", "UPL.NS", "BPCL.NS", "IOC.NS",
    "ONGC.NS", "SHREECEM.NS", "DIVISLAB.NS", "APOLLOHOSP.NS", "AXISBANK.NS",
    "KOTAKBANK.NS", "INDUSINDBK.NS", "EICHERMOT.NS", "M&M.NS", "ADANIPORTS.NS",
    "ADANIENT.NS", "JIOFIN.NS", "SWIGGY.NS", "ZOMATO.NS", "DMART.NS",
    "PIDILITIND.NS", "HAVELLS.NS", "BERGEPAINT.NS", "BOSCHLTD.NS", "DLF.NS"
]

# SENSEX 30 stock symbols (BSE - Bombay Stock Exchange)
# Uses .BO suffix for BSE
SENSEX_30_SYMBOLS = [
    "RELIANCE.BO", "TCS.BO", "HDFCBANK.BO", "ICICIBANK.BO", "SBIN.BO",
    "BAJFINANCE.BO", "HCLTECH.BO", "BHARTIARTL.BO", "MARUTI.BO", "TITAN.BO",
    "SUNPHARMA.BO", "BAJAJ-AUTO.BO", "WIPRO.BO", "ULTRACEMCO.BO", "ASIANPAINT.BO",
    "NESTLEIND.BO", "TECHM.BO", "HINDUNILVR.BO", "LT.BO", "POWERGRID.BO",
    "NTPC.BO", "COALINDIA.BO", "GRASIM.BO", "JSWSTEEL.BO", "TATASTEEL.BO",
    "HEROMOTOCO.BO", "CIPLA.BO", "UPL.BO", "BPCL.BO", "IOC.BO"
]

# BSE (Bombay Stock Exchange) representative symbols
# Yahoo Finance uses .BO suffix for BSE
BSE_SYMBOLS = [
    "500002.BO", "500003.BO", "500008.BO", "500010.BO", "500020.BO",
    "500025.BO", "500027.BO", "500028.BO", "500030.BO", "500031.BO",
    "500032.BO", "500034.BO", "500035.BO", "500036.BO", "500037.BO",
    "500041.BO", "500042.BO", "500043.BO", "500044.BO", "500045.BO",
    "500049.BO", "500050.BO", "500051.BO", "500052.BO", "500053.BO",
    "500055.BO", "500056.BO", "500057.BO", "500058.BO", "500059.BO",
    "500060.BO", "500061.BO", "500062.BO", "500063.BO", "500064.BO",
    "500065.BO", "500066.BO", "500067.BO", "500068.BO", "500069.BO",
    "500070.BO", "500071.BO", "500072.BO", "500073.BO", "500074.BO",
    "500075.BO", "500076.BO", "500077.BO", "500078.BO", "500079.BO"
]

symbol_cache = {}

async def resolve_yahoo_symbol(query: str) -> Dict[str, Any]:
    try:
        query = query.strip()

        # Return from cache if exists
        if query in symbol_cache:
            return symbol_cache[query]

        # If query already looks like a valid symbol (.NS or .BO), validate it directly
        if query.endswith('.NS') or query.endswith('.BO'):
            try:
                stock = yf.Ticker(query)
                df = stock.history(period="5d")
                if not df.empty:
                    result = {
                        "symbol": query,
                        "exchange": "NSE" if query.endswith(".NS") else "BSE",
                        "status": "success"
                    }
                    symbol_cache[query] = result
                    return result
            except:
                pass  # Continue to search if validation fails

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json,text/plain,*/*",
            "Accept-Language": "en-US,en;q=0.9",
            "Connection": "keep-alive"
        }

        async with httpx.AsyncClient(headers=headers, timeout=10.0) as client:
            response = await client.get(
                "https://query1.finance.yahoo.com/v1/finance/search",
                params={"q": query}
            )

            response.raise_for_status()
            data = response.json()

            quotes = data.get("quotes", [])

            nse = None
            bse = None

            for q in quotes:
                if q.get("quoteType") == "EQUITY":
                    symbol = q.get("symbol", "")
                    exchange = q.get("exchange", "")

                    if exchange == "NSE" and symbol.endswith(".NS"):
                        nse = symbol
                        break

                    if exchange == "BSE" and symbol.endswith(".BO"):
                        bse = symbol

            resolved_symbol = nse if nse else bse

            if resolved_symbol:
                result = {
                    "symbol": resolved_symbol,
                    "exchange": "NSE" if resolved_symbol.endswith(".NS") else "BSE",
                    "status": "success"
                }

                symbol_cache[query] = result
                return result

            return {
                "error": f"No NSE or BSE symbol found for '{query}'",
                "status": "error"
            }

    except Exception:
    # Fallback: Try direct NSE/BSE guess
        try:
            base = query.replace(" ", "").upper()
            for symbol in [f"{base}.NS", f"{base}.BO"]:
                stock = yf.Ticker(symbol)
                df = stock.history(period="5d")
                if not df.empty:
                    return {
                        "symbol": symbol,
                        "exchange": "NSE" if symbol.endswith(".NS") else "BSE",
                        "status": "success"
                    }
        except:
            pass

        return {
            "error": f"Symbol resolution failed for '{query}'",
            "status": "error"
        }



def get_stage_from_e(e_value: float) -> str:
    if e_value == float('inf'):
        return "Invalid / Overextended"

    if e_value < 30:
        return "Very Attractive"
    elif e_value < 80:
        return "Attractive"
    elif e_value < 150:
        return "Moderate"
    elif e_value < 300:
        return "Risky"
    else:
        return "High Risk"


def calculate_e_value(price: float, d: float) -> float:
    """
    Calculate E value (Boss Final Logic).
    
    Formula: E = Price / D
    
    Args:
        price: Current stock price
        d: The D value ((D1 + D2) / 2)
    
    Returns:
        E value (higher = more dangerous, lower = better entry)
    """
    if d <= 0:
        return float('inf')
    return price / d


def fetch_stock_data(symbol: str, period: str = "3mo") -> Optional[pd.DataFrame]:
    """
    Fetch historical stock data using yfinance.
    
    Args:
        symbol: Stock symbol (e.g., 'TCS.NS' for NSE, '500002.BS' for BSE)
        period: Time period to fetch ('1mo', '3mo', '6mo', '1y')
    
    Returns:
        DataFrame with stock data or None if error
    """
    try:
        stock = yf.Ticker(symbol)
        df = stock.history(period=period)
        if df.empty:
            return None
        return df
    except Exception as e:
        print(f"Error fetching data for {symbol}: {e}")
        return None


def fetch_bse_stock_data(symbol: str, period: str = "3mo") -> Optional[pd.DataFrame]:
    """
    Fetch historical BSE stock data using yfinance.
    
    Args:
        symbol: BSE stock symbol (e.g., '500002' or with .BS suffix)
        period: Time period to fetch ('1mo', '3mo', '6mo', '1y')
    
    Returns:
        DataFrame with stock data or None if error
    """
    try:
        # Add .BS suffix if not present
        if not symbol.endswith(".BO"):
            bse_symbol = f"{symbol}.BO"
        else:
            bse_symbol = symbol
        
        stock = yf.Ticker(bse_symbol)
        df = stock.history(period=period)
        if df.empty:
            print(f"No data found for {bse_symbol}")
            return None
        return df
    except Exception as e:
        print(f"Error fetching BSE data for {symbol}: {e}")
        return None


def calculate_ema(data: pd.DataFrame, period: int) -> pd.Series:
    """
    Calculate Exponential Moving Average using pandas ewm.
    
    Args:
        data: DataFrame with 'Close' column
        period: EMA period
    
    Returns:
        Series with EMA values
    """
    return data["Close"].ewm(span=period, adjust=False).mean()


def calculate_bullish_investment_score(current_price: float, ema_fast: float, ema_slow: float, is_bullish: bool = True, weight_d1: float = 50, weight_d2: float = 50) -> Dict[str, Any]:
    """
    Calculate the Bullish Investment Score based on EMA 9 and EMA 26.
    
    Formula (Boss Final Logic):
    - D1 = Price - EMA Fast (9)
    - D2 = EMA Fast (9) - EMA Slow (26)
    - D = (D1 + D2) / 2
    - E = Price / D
    
    W (Weighted Score):
    - W = (D1 * weight_d1 + D2 * weight_d2) / 100
    - weight_d1 and weight_d2 must sum to 100
    
    Interpretation:
    - Higher E → More Dangerous
    - Lower E → Better Entry
    
    Args:
        current_price: Current share price
        ema_fast: 9-day EMA
        ema_slow: 26-day EMA
        is_bullish: Whether the stock is in bullish state (Price > EMA9 > EMA26)
        weight_d1: Weight for D1 (default 50)
        weight_d2: Weight for D2 (default 50)
    
    Returns:
        Dictionary with score value and interpretation
    """
    # Validate weights
    if weight_d1 + weight_d2 != 100:
        return {
            "e": 0,
            "d1": 0,
            "d2": 0,
            "d": 0,
            "w": 0,
            "interpretation": "Invalid weights - weight_d1 + weight_d2 must equal 100",
            "stage": "unknown",
            "is_applicable": False
        }
    
    if current_price <= 0:
        return {
            "e": 0,
            "d1": 0,
            "d2": 0,
            "d": 0,
            "w": 0,
            "interpretation": "Invalid price",
            "stage": "unknown",
            "is_applicable": False
        }
    
    # Calculate D values
    d1 = current_price - ema_fast
    d2 = ema_fast - ema_slow
    d = (d1 + d2) / 2
    
    # Calculate W (Weighted Score)
    w = (d1 * weight_d1 + d2 * weight_d2) / 100

    if not is_bullish:
        e_non_bullish = None if d == 0 else round(current_price / d, 2)
        return {
            "e": e_non_bullish,
            "d1": round(d1, 2),
            "d2": round(d2, 2),
            "d": round(d, 2),
            "w": round(w, 2),
            "interpretation": "Non-bullish structure: values shown for reference only",
            "stage": "N/A",
            "is_applicable": False
        }
    
    if d <= 0:
        return {
            "e": None,
            "d1": round(d1, 2),
            "d2": round(d2, 2),
            "d": round(d, 2),
            "w": round(w, 2),
            "interpretation": "Overextended or weak structure - Avoid entry",
            "stage": "Invalid / Overextended",
            "is_applicable": True
        }
    
    # Calculate E (Boss Final Logic)
    e = calculate_e_value(current_price, d)
    
    # Get stage based on E value
    stage = get_stage_from_e(e)
    
    # Interpretation based on E
    if e < 50:
        interpretation = "Very attractive entry point - Excellent opportunity"
    elif e < 100:
        interpretation = "Attractive entry point - Good opportunity"
    elif e < 200:
        interpretation = "Moderate entry point - Still reasonable"
    elif e < 400:
        interpretation = "Risky entry point - Stretched from optimal"
    else:
        interpretation = "High risk - Overextended, wait for pullback"
    
    return {
        "e": round(e, 2),
        "d1": round(d1, 2),
        "d2": round(d2, 2),
        "d": round(d, 2),
        "w": round(w, 2),
        "interpretation": interpretation,
        "stage": stage,
        "is_applicable": True
    }


def get_last_closing_price(data: pd.DataFrame) -> float:
    """
    Get the last closing price from the data.
    
    Args:
        data: DataFrame with stock data
    
    Returns:
        Last closing price
    """
    return float(data["Close"].iloc[-1])


def get_last_ema_value(ema_series: pd.Series) -> float:
    """
    Get the last EMA value from the series.
    
    Args:
        ema_series: Series with EMA values
    
    Returns:
        Last EMA value
    """
    return float(ema_series.iloc[-1])


def analyze_stock_signal(symbol: str, fast_period: int = 9, slow_period: int = 26, 
                         days: int = 60, weight_d1: float = 50, weight_d2: float = 50) -> Dict[str, Any]:
    """
    Analyze a single stock for EMA crossover signals.
    
    Args:
        symbol: Stock symbol (e.g., 'TCS.NS')
        fast_period: Fast EMA period (default: 9)
        slow_period: Slow EMA period (default: 26)
        days: Number of days to fetch (default: 60)
        weight_d1: Weight for D1 (default: 50)
        weight_d2: Weight for D2 (default: 50)
    
    Returns:
        Dictionary with analysis results
    """
    try:
        # Fetch stock data
        stock = yf.Ticker(symbol)
        df = stock.history(period=f"{days}d")
        
        if df.empty:
            return {
                "symbol": symbol,
                "error": "No data available for this symbol",
                "status": "error"
            }
        
        # Calculate EMAs
        ema_fast = calculate_ema(df, fast_period)
        ema_slow = calculate_ema(df, slow_period)
        
        # Get current values
        current_price = get_last_closing_price(df)
        current_fast = get_last_ema_value(ema_fast)
        current_slow = get_last_ema_value(ema_slow)
        
        # Get previous day's values
        prev_fast = float(ema_fast.iloc[-2])
        prev_slow = float(ema_slow.iloc[-2])
        
        # Determine signal
        signal = ""
        signal_type = ""
        
        # Fresh crossover detection
        if current_fast > current_slow and prev_fast <= prev_slow:
            signal = "Fresh Bullish"
            signal_type = "fresh_bullish"
        elif current_fast < current_slow and prev_fast >= prev_slow:
            signal = "Fresh Bearish"
            signal_type = "fresh_bearish"
        elif current_fast > current_slow:
            signal = "Bullish"
            signal_type = "bullish"
        else:
            signal = "Bearish"
            signal_type = "bearish"
        
        # Get last update time
        last_update = df.index[-1].strftime("%Y-%m-%d %H:%M:%S")
        
        # Calculate Bullish Investment Score using new formula (only for bullish stocks)
        is_bullish = signal_type in ["bullish", "fresh_bullish"]
        investment_score = calculate_bullish_investment_score(
            current_price, current_fast, current_slow, is_bullish, weight_d1, weight_d2
        )
        
        return {
            "symbol": symbol,
            "price": round(current_price, 2),
            "ema9": round(current_fast, 2),
            "ema26": round(current_slow, 2),
            "fast_period": fast_period,
            "slow_period": slow_period,
            "signal": signal,
            "signal_type": signal_type,
            "last_update": last_update,
            "e": investment_score.get("e", 0),
            "d": investment_score.get("d", 0),
            "d1": investment_score.get("d1"),
            "d2": investment_score.get("d2"),
            "w": investment_score.get("w"),
            "stage": investment_score.get("stage", "N/A"),
            "interpretation": investment_score.get("interpretation", ""),
            "is_applicable": investment_score.get("is_applicable", False),
            "status": "success"
        }
        
    except Exception as e:
        return {
            "symbol": symbol,
            "error": str(e),
            "status": "error"
        }


def scan_multiple_stocks(symbols: List[str], fast_period: int = 9, 
                         slow_period: int = 26, weight_d1: float = 50, 
                         weight_d2: float = 50) -> List[Dict[str, Any]]:
    """
    Scan multiple stocks for EMA crossover signals.
    
    Args:
        symbols: List of stock symbols
        fast_period: Fast EMA period (default: 9)
        slow_period: Slow EMA period (default: 26)
    
    Returns:
        List of analysis results for each stock
    """
    results = []
    
    for symbol in symbols:
        result = analyze_stock_signal(symbol, fast_period, slow_period, 
                                    weight_d1=weight_d1, weight_d2=weight_d2)
        results.append(result)
    
    return results


def get_dashboard_stats(results: List[Dict[str, Any]]) -> Dict[str, int]:
    """
    Calculate dashboard statistics from scan results.
    
    Args:
        results: List of stock analysis results
    
    Returns:
        Dictionary with counts
    """
    total = 0
    bullish = 0
    bearish = 0
    fresh_bullish = 0
    fresh_bearish = 0
    errors = 0
    
    for result in results:
        if result["status"] == "error":
            errors += 1
            continue
        
        total += 1
        signal_type = result.get("signal_type", "")
        
        if signal_type == "bullish":
            bullish += 1
        elif signal_type == "bearish":
            bearish += 1
        elif signal_type == "fresh_bullish":
            fresh_bullish += 1
        elif signal_type == "fresh_bearish":
            fresh_bearish += 1
    
    return {
        "total": total,
        "bullish": bullish,
        "bearish": bearish,
        "fresh_bullish": fresh_bullish,
        "fresh_bearish": fresh_bearish,
        "errors": errors
    }


def get_stock_info(symbol: str) -> Dict[str, Any]:
    """
    Get basic stock information.
    
    Args:
        symbol: Stock symbol
    
    Returns:
        Dictionary with stock info
    """
    try:
        stock = yf.Ticker(symbol)
        info = stock.info
        return {
            "symbol": symbol,
            "company_name": info.get("longName", info.get("shortName", symbol)),
            "sector": info.get("sector", "N/A"),
            "industry": info.get("industry", "N/A"),
            "market_cap": info.get("marketCap", "N/A"),
            "status": "success"
        }
    except Exception as e:
        return {
            "symbol": symbol,
            "error": str(e),
            "status": "error"
        }
