import {
  getMarket,
  getMarkets,
  getMarketPrices,
  getMarketTokenIds,
  formatVolume,
} from "@/lib/polymarket";
import MarketDetailClient from "./MarketDetailClient";

export const revalidate = 30;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function MarketDetailPage({ params }: PageProps) {
  const { slug } = await params;
  
  let market;
  try {
    // Try fetching by numeric ID first
    market = await getMarket(slug);
  } catch {
    // If that fails, try searching by slug
    try {
      const results = await getMarkets({ limit: 1 });
      // Search for market with matching slug
      const allMarkets = await fetch(
        `https://gamma-api.polymarket.com/markets?slug=${encodeURIComponent(slug)}&limit=1`,
        { next: { revalidate: 30 }, headers: { Accept: 'application/json' } }
      );
      if (allMarkets.ok) {
        const data = await allMarkets.json();
        if (data && data.length > 0) {
          market = data[0];
        }
      }
    } catch {
      // both methods failed
    }
  }

  if (!market) {
    return (
      <main className="page-content">
        <div className="glass-card-static empty-state">
          <div className="empty-icon">⚠️</div>
          <h3 className="empty-title">Market not found</h3>
          <p className="empty-desc">
            Could not load market &quot;{slug}&quot;. It may have been removed or the ID is incorrect.
          </p>
        </div>
      </main>
    );
  }

  const prices = getMarketPrices(market);
  const tokenIds = getMarketTokenIds(market);
  const vol = market.volumeNum || parseFloat(market.volume) || 0;
  const liq = market.liquidityNum || parseFloat(market.liquidity) || 0;

  return (
    <main className="page-content">
      {/* Back link */}
      <div style={{ marginBottom: "16px" }}>
        <a
          href="/markets"
          style={{
            color: "var(--text-secondary)",
            fontSize: "0.85rem",
            fontFamily: "var(--font-mono)",
          }}
        >
          ← Back to Explorer
        </a>
      </div>

      {/* Question */}
      <h1
        className="detail-question animate-in"
        style={{ marginBottom: "8px" }}
      >
        {market.question}
      </h1>

      {market.description && (
        <p
          className="page-subtitle animate-in animate-delay-1"
          style={{ marginBottom: "24px", maxWidth: "800px" }}
        >
          {market.description.slice(0, 300)}
          {market.description.length > 300 ? "..." : ""}
        </p>
      )}

      {/* Action Button */}
      <div className="animate-in animate-delay-1" style={{ marginBottom: "32px" }}>
        <a 
          href={`https://polymarket.com/market/${market.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="primary-btn"
          style={{ display: "inline-flex", gap: "8px", alignItems: "center", padding: "10px 20px", fontSize: "0.9rem" }}
        >
          <span>Bet on Polymarket</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
        </a>
      </div>

      {/* Prices */}
      <div className="detail-prices-large animate-in animate-delay-2">
        <div className="detail-price-block yes">
          <div className="detail-price-label">YES</div>
          <div className="detail-price-value">
            {(prices.yes * 100).toFixed(1)}¢
          </div>
        </div>
        <div className="detail-price-block no">
          <div className="detail-price-label">NO</div>
          <div className="detail-price-value">
            {(prices.no * 100).toFixed(1)}¢
          </div>
        </div>
      </div>

      {/* Meta Grid */}
      <div
        className="detail-meta-grid animate-in animate-delay-3"
        style={{ marginBottom: "32px" }}
      >
        <div className="detail-meta-item">
          <div className="detail-meta-label">Volume</div>
          <div className="detail-meta-value">{formatVolume(vol)}</div>
        </div>
        <div className="detail-meta-item">
          <div className="detail-meta-label">Liquidity</div>
          <div className="detail-meta-value">{formatVolume(liq)}</div>
        </div>
        <div className="detail-meta-item">
          <div className="detail-meta-label">Status</div>
          <div
            className="detail-meta-value"
            style={{
              color: market.active
                ? "var(--accent-green)"
                : "var(--accent-red)",
            }}
          >
            {market.active ? "● Active" : "● Closed"}
          </div>
        </div>
        <div className="detail-meta-item">
          <div className="detail-meta-label">End Date</div>
          <div className="detail-meta-value">
            {market.endDate
              ? new Date(market.endDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "—"}
          </div>
        </div>
      </div>

      {/* Client-side chart + orderbook */}
      <MarketDetailClient
        tokenIds={tokenIds}
        conditionId={market.conditionId}
      />
    </main>
  );
}
