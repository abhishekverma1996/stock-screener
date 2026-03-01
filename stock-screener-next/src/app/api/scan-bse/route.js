import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

export async function POST(request) {
  try {
    const body = await request.json();
    const { fast_period, slow_period } = body;

    // Proxy to FastAPI backend
    const response = await fetch(`${API_BASE_URL}/scan-bse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fast_period,
        slow_period,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to scan BSE stocks');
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

  try {
    const response = await fetch(
      `${API_BASE_URL}/scan-bse?fast_period=${fast_period}&slow_period=${slow_period}`
    );

    if (!response.ok) {
      throw new Error('Failed to scan BSE stocks');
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
