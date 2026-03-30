# PolyM — Polymarket Intelligence Platform

Real-time analytics platform for detecting market inefficiencies, arbitrage opportunities, and trading signals on [Polymarket](https://polymarket.com).

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Bot-339933?logo=node.js)
![Telegram](https://img.shields.io/badge/Telegram-Bot-26A5E4?logo=telegram)

**[Live Demo](https://polym.vercel.app)**

## Overview

PolyM consists of two components:

- **polym-app** — A Next.js 16 dashboard with real-time market analytics, opportunity scanning, and order book visualization
- **polym-bot** — A Telegram bot that sends automated alerts for detected trading opportunities

## Features

### Dashboard & Market Explorer
- Live market statistics (volume, prices, liquidity)
- Search, filter, and sort markets by category
- Detailed market pages with price history charts and order book visualization
- Top markets leaderboard with efficiency metrics

### Opportunity Scanner
- **Misprice Detection** — Identifies arbitrage when YES + NO prices don't sum to 100¢
- **Spread Analysis** — Finds wide bid-ask gaps for market maker opportunities
- **Volume Spike Tracking** — Detects whale trading activity in real-time
- Scoring algorithm ranks opportunities by profitability

### Telegram Alert Bot
- Real-time notifications for detected opportunities
- Commands: `/markets`, `/scan`, `/search`, `/trending`, `/tag`, `/alerts`
- Configurable auto-alerts with de-duplication logic

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | Next.js 16 (App Router, Server Components) |
| Language | TypeScript 5 |
| UI | React 19, Custom CSS Design System (zero external UI libs) |
| Charts | Canvas API |
| Bot | Node.js, node-telegram-bot-api |
| APIs | Polymarket Gamma API, CLOB API |
| Deployment | Vercel |

## Architecture

```
PolyM/
├── polym-app/          # Next.js dashboard
│   ├── src/
│   │   ├── app/        # Pages (dashboard, markets, scanner, leaderboard)
│   │   ├── components/ # UI components (Navbar, MarketCard, PriceChart, OrderBook)
│   │   └── lib/        # API service layer & helpers
│   └── public/         # Static assets
└── polym-bot/          # Telegram alert bot
    └── bot.js          # Bot logic with opportunity detection
```

## Getting Started

### Dashboard

```bash
cd polym-app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Telegram Bot

```bash
cd polym-bot
npm install
TELEGRAM_BOT_TOKEN=your_token npm start
```

## API Integrations

- **Gamma API** — Market metadata, events, tags
- **CLOB API** — Real-time order books, midpoints, spreads, price history
- **Gumroad API** — License key verification for premium features

## License

MIT
