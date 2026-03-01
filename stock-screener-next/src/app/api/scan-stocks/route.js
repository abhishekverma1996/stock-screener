import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

export async function POST(request) {
  try {
    const body = await request.json();
    const { fast_period, slow_period, index = 'nifty50', weight_d1, weight_d2 } = body;

    // Proxy to FastAPI backend
    const endpoint = index === 'sensex30' ? '/scan/sensex30' : '/scan/nifty50';
    const response = await fetch(`${API_BASE_URL}${endpoint}?fast_period=${fast_period || 9}&slow_period=${slow_period || 26}&weight_d1=${weight_d1 || 50}&weight_d2=${weight_d2 || 50}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error('Failed to scan stocks');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { status: 'error', error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const fast_period = searchParams.get('fast_period') || 9;
  const slow_period = searchParams.get('slow_period') || 26;
  const index = searchParams.get('index') || 'nifty50';
  const weight_d1 = searchParams.get('weight_d1') || 50;
  const weight_d2 = searchParams.get('weight_d2') || 50;

  try {
    const endpoint = index === 'sensex30' ? '/scan/sensex30' : '/scan/nifty50';
    const response = await fetch(
      `${API_BASE_URL}${endpoint}?fast_period=${fast_period}&slow_period=${slow_period}&weight_d1=${weight_d1}&weight_d2=${weight_d2}`
    );

    if (!response.ok) {
      throw new Error('Failed to scan stocks');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { status: 'error', error: error.message },
      { status: 500 }
    );
  }
}
