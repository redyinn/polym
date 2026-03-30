// PolyM — Polymarket API Service Layer
// Wraps Gamma API, CLOB API, and Data API

const GAMMA_BASE = 'https://gamma-api.polymarket.com';
const CLOB_BASE = 'https://clob.polymarket.com';
const DATA_BASE = 'https://data-api.polymarket.com';

// ── Types ──

export interface Market {
  id: string;
  question: string;
  slug: string;
  conditionId: string;
  description: string;
  outcomePrices: string;
  volume: string;
  volume24hr: string;
  volumeNum: number;
  liquidity: string;
  liquidityNum: number;
  active: boolean;
  closed: boolean;
  image: string;
  icon: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
  clobTokenIds: string;
  tokens: Token[];
  tags?: Tag[];
  spread?: number;
}

export interface Token {
  token_id: string;
  outcome: string;
  price: number;
  winner: boolean;
}

export interface Tag {
  id: string;
  label: string;
  slug: string;
}

export interface Event {
  id: string;
  slug: string;
  title: string;
  description: string;
  markets: Market[];
  startDate: string;
  endDate: string;
  volume: number;
  liquidity: number;
  active: boolean;
  closed: boolean;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  tags?: Tag[];
}

export interface OrderBookEntry {
  price: string;
  size: string;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  asset_id: string;
  hash: string;
  market: string;
  timestamp: string;
}

export interface PricePoint {
  t: number; // timestamp
  p: number; // price
}

export interface Opportunity {
  type: 'spread' | 'misprice' | 'volume';
  market: Market;
  score: number;
  detail: string;
  value: string;
}

// ── Helpers ──

async function fetchJSON<T>(url: string, revalidate = 30): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate },
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText} for ${url}`);
  }
  return res.json();
}

function parseOutcomePrices(market: Market): { yes: number; no: number } {
  try {
    const prices = JSON.parse(market.outcomePrices || '[]');
    return {
      yes: parseFloat(prices[0]) || 0,
      no: parseFloat(prices[1]) || 0,
    };
  } catch {
    return { yes: 0, no: 0 };
  }
}

function parseClobTokenIds(market: Market): string[] {
  try {
    return JSON.parse(market.clobTokenIds || '[]');
  } catch {
    return [];
  }
}

export function formatVolume(vol: number | string): string {
  const v = typeof vol === 'string' ? parseFloat(vol) : vol;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

export function formatPrice(price: number): string {
  return `${(price * 100).toFixed(1)}¢`;
}

// ── Gamma API ──

export async function getMarkets(params: {
  limit?: number;
  offset?: number;
  order?: string;
  ascending?: boolean;
  active?: boolean;
  closed?: boolean;
  tag?: string;
} = {}): Promise<Market[]> {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  if (params.order) query.set('order', params.order);
  if (params.ascending !== undefined) query.set('ascending', String(params.ascending));
  if (params.active !== undefined) query.set('active', String(params.active));
  if (params.closed !== undefined) query.set('closed', String(params.closed));
  if (params.tag) query.set('tag_slug', params.tag);

  return fetchJSON<Market[]>(`${GAMMA_BASE}/markets?${query.toString()}`);
}

export async function getMarket(id: string): Promise<Market> {
  return fetchJSON<Market>(`${GAMMA_BASE}/markets/${id}`);
}

export async function searchMarkets(query: string, limit = 20): Promise<Market[]> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  // Gamma's public search
  try {
    const results = await fetchJSON<Market[]>(`${GAMMA_BASE}/markets?_q=${encodeURIComponent(query)}&limit=${limit}&active=true&closed=false`);
    return results;
  } catch {
    return [];
  }
}

export async function getEvents(params: {
  limit?: number;
  offset?: number;
  active?: boolean;
  tag?: string;
} = {}): Promise<Event[]> {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  if (params.active !== undefined) query.set('active', String(params.active));
  if (params.tag) query.set('tag', params.tag);

  return fetchJSON<Event[]>(`${GAMMA_BASE}/events?${query.toString()}`);
}

export async function getTags(): Promise<Tag[]> {
  return fetchJSON<Tag[]>(`${GAMMA_BASE}/tags`);
}

// ── CLOB API ──

export async function getOrderBook(tokenId: string): Promise<OrderBook> {
  return fetchJSON<OrderBook>(`${CLOB_BASE}/book?token_id=${tokenId}`, 15);
}

export async function getMidpoint(tokenId: string): Promise<{ mid: string }> {
  return fetchJSON<{ mid: string }>(`${CLOB_BASE}/midpoint?token_id=${tokenId}`, 15);
}

export async function getSpread(tokenId: string): Promise<{ spread: string }> {
  return fetchJSON<{ spread: string }>(`${CLOB_BASE}/spread?token_id=${tokenId}`, 15);
}

export async function getPriceHistory(
  tokenId: string,
  interval: string = '1d',
  fidelity: number = 60
): Promise<{ history: PricePoint[] }> {
  return fetchJSON<{ history: PricePoint[] }>(
    `${CLOB_BASE}/prices-history?market=${tokenId}&interval=${interval}&fidelity=${fidelity}`,
    60
  );
}

// ── Composite Functions ──

export function getMarketPrices(market: Market) {
  return parseOutcomePrices(market);
}

export function getMarketTokenIds(market: Market) {
  return parseClobTokenIds(market);
}

// ── Opportunity Detection ──

export function detectOpportunities(markets: Market[]): Opportunity[] {
  const opportunities: Opportunity[] = [];

  for (const market of markets) {
    if (!market.active || market.closed) continue;

    const prices = parseOutcomePrices(market);
    const vol = market.volumeNum || parseFloat(market.volume) || 0;
    const liq = market.liquidityNum || parseFloat(market.liquidity) || 0;

    // 1. Misprice calculation (True Arbitrage: YES + NO < 1.00)
    const totalPrice = prices.yes + prices.no;
    
    // Filter Ghost Markets: Only flag clear arbitrage on liquid markets
    if (totalPrice > 0.05 && totalPrice < 0.98 && prices.yes > 0 && prices.no > 0 && liq > 500) {
      const deviation = 1.0 - totalPrice;
      const roiPercent = (deviation / totalPrice) * 100;
      
      // Calculate a financial score prioritizing higher ROI and decent liquidity
      const liqScore = Math.min(liq / 10000, 1) * 20; // up to 20 points
      const roiScore = Math.min(roiPercent * 10, 79); // up to 79 points
      const score = Math.round(liqScore + roiScore);

      opportunities.push({
        type: 'misprice',
        market,
        score,
        detail: `GUARANTEED ${roiPercent.toFixed(1)}% ROI | Cost: ${(totalPrice * 100).toFixed(1)}¢ → Yield: $1.00`,
        value: `+${roiPercent.toFixed(1)}% ROI`,
      });
    }

    // 2. Wide spread detection (Market Maker opportunity)
    if (prices.yes > 0.10 && prices.yes < 0.90 && liq > 2000) {
      const impliedSpread = Math.abs(1 - totalPrice);
      if (impliedSpread > 0.04) {
        const score = Math.min(Math.round(impliedSpread * 150), 99);
        opportunities.push({
          type: 'spread',
          market,
          score,
          detail: `Spread Gap: ${(impliedSpread * 100).toFixed(1)}¢ | M.M. Yield potential`,
          value: `${(impliedSpread * 100).toFixed(1)}¢ Gap`,
        });
      }
    }

    // 3. Volume spikes (Whale tracking)
    const vol24h = parseFloat(market.volume24hr) || 0;
    if (vol > 0 && vol24h > 0) {
      const ratio = vol24h / vol;
      // High volume relative to total, with a significant USD base
      if (ratio > 0.10 && vol24h > 50000) {
        const score = Math.min(Math.round(ratio * 120), 95);
        opportunities.push({
          type: 'volume',
          market,
          score,
          detail: `WHALE ALERT: ${formatVolume(vol24h)} traded in 24h (${(ratio * 100).toFixed(1)}% of all-time)`,
          value: `🔥 ${(ratio * 100).toFixed(0)}% Spike`,
        });
      }
    }
  }

  // Sort by score descending
  opportunities.sort((a, b) => b.score - a.score);
  return opportunities.slice(0, 50);
}
