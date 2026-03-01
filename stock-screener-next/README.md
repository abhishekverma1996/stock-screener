# Stock Screener - Next.js Frontend

This is the Next.js frontend for the Stock Screener application, converted from the original FastAPI HTML templates to use MUI (Material-UI) while maintaining the same design.

## Features

- **Dashboard**: Overview of stock screening statistics and quick analysis
- **Single Stock Screener**: Analyze individual stocks with EMA crossover strategy
- **Multi Stock Scanner**: Scan NSE stocks for bullish/bearish signals
- **BSE Stock Scanner**: Scan BSE stocks with investment ratio analysis

## Tech Stack

- **Next.js 14** - React framework with App Router
- **MUI (Material-UI) 5** - UI component library
- **Axios** - HTTP client for API requests

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Navigate to the project directory:

```bash
cd stock-screener-next
```

2. Install dependencies:

```bash
npm install
```

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
stock-screener-next/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze-stock/
│   │   │   │   └── route.js      # API route for single stock analysis
│   │   │   ├── scan-stocks/
│   │   │   │   └── route.js      # API route for NSE stock scanning
│   │   │   └── scan-bse/
│   │   │       └── route.js       # API route for BSE stock scanning
│   │   ├── bse/
│   │   │   └── page.js            # BSE Stock Scanner page
│   │   ├── multi-stock/
│   │   │   └── page.js           # Multi Stock Scanner page
│   │   ├── single-stock/
│   │   │   └── page.js           # Single Stock Screener page
│   │   ├── globals.css           # Global styles
│   │   ├── layout.js             # Root layout with MUI ThemeProvider
│   │   └── page.js               # Dashboard page
│   └── components/
│       ├── Layout.js             # Main layout component (navbar, sidebar, footer)
│       └── Theme/
│           ├── ThemeRegistry.js  # MUI Theme Registry
│           └── theme.js          # MUI Theme configuration
├── package.json
├── next.config.js
└── jsconfig.json
```

## API Integration

The frontend is configured to proxy API requests to the FastAPI backend running at `http://localhost:8000`. The API routes are defined in `src/app/api/` and forward requests to the backend.

Make sure the FastAPI backend is running before using the application:

```bash
cd ..
cd app
uvicorn main:app --reload
```

## Customization

### Theme

The MUI theme is configured in `src/components/Theme/theme.js`. You can modify colors, typography, and component styles there.

### Styles

Custom CSS styles are in `src/app/globals.css`. These complement the MUI theme with custom classes for animations, stat cards, badges, etc.

## License

MIT License
