'use client';

import { useEffect, useRef } from 'react';
import { createChart, CrosshairMode, CandlestickSeries } from 'lightweight-charts';
import { getApiBaseUrl } from '@/lib/apiBaseUrl';

export default function CandlestickChart({ symbol }) {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!symbol || !chartContainerRef.current) return;

    let chart;

    const fetchData = async () => {
      try {
        const response = await fetch(
          `${getApiBaseUrl()}/api/chart?symbol=${encodeURIComponent(
            symbol
          )}&interval=5d`,
          { cache: 'no-store' }
        );

        const json = await response.json();
        const candles = Array.isArray(json?.candles)
          ? json.candles
          : [];

        if (!candles.length) return;

        const formattedData = candles.map((c) => ({
          time: new Date(c.time * 1000)
            .toISOString()
            .split('T')[0],
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));

        // Clear old chart if exists
        if (chartRef.current) {
          chartRef.current.remove();
        }

        chart = createChart(chartContainerRef.current, {
          width: chartContainerRef.current.clientWidth,
          height: 500,
          layout: {
            background: { color: '#ffffff' },
            textColor: '#000',
          },
          crosshair: {
            mode: CrosshairMode.Normal,
          },
          grid: {
            vertLines: { color: '#eee' },
            horzLines: { color: '#eee' },
          },
          timeScale: {
            borderColor: '#ccc',
          },
          rightPriceScale: {
            borderColor: '#ccc',
          },
        });

        const candleSeries = chart.addSeries(CandlestickSeries);
        candleSeries.setData(formattedData);

        chart.timeScale().fitContent();

        chartRef.current = chart;

        // Responsive resize
        const handleResize = () => {
          chart.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        };

        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
        };
      } catch (error) {
        console.error('Chart fetch error:', error);
      }
    };

    fetchData();

    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
      }
    };
  }, [symbol]);

  return (
    <div
      ref={chartContainerRef}
      style={{
        width: '100%',
        height: '500px',
      }}
    />
  );
}
