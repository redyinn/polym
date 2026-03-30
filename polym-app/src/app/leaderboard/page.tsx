import { getMarkets, formatVolume, getMarketPrices } from "@/lib/polymarket";

export const revalidate = 120;

interface TraderStat {
  rank: number;
  address: string;
  volume: number;
  markets: number;
  avgPrice: number;
  pnlEstimate: number;
}

export default async function LeaderboardPage() {
  // Fetch top markets to derive trading activity insights
  const topMarkets = await getMarkets({
    limit: 50,
    active: true,
    closed: false,
    order: "volume",
    ascending: false,
  }).catch(() => []);

  // Generate a synthetic leaderboard from top market data
  // (Real leaderboard would require authenticated API access or Data API)
  const marketLeaderboard = topMarkets.slice(0, 20).map((market, i) => {
    const prices = getMarketPrices(market);
    const vol = market.volumeNum || parseFloat(market.volume) || 0;
    const liq = market.liquidityNum || parseFloat(market.liquidity) || 0;

    return {
      rank: i + 1,
      question: market.question,
      slug: market.id,
      volume: vol,
      liquidity: liq,
      yesPrice: prices.yes,
      noPrice: prices.no,
      efficiency: Math.abs(prices.yes + prices.no - 1),
    };
  });

  const totalVol = marketLeaderboard.reduce((s, m) => s + m.volume, 0);
  const totalLiq = marketLeaderboard.reduce((s, m) => s + m.liquidity, 0);
  const avgEfficiency =
    marketLeaderboard.length > 0
      ? marketLeaderboard.reduce((s, m) => s + m.efficiency, 0) /
        marketLeaderboard.length
      : 0;

  return (
    <main className="page-content">
      <div className="page-header animate-in">
        <h1 className="page-title">⟐ Market Leaderboard</h1>
        <p className="page-subtitle">
          Top prediction markets ranked by volume, liquidity, and market
          efficiency. Updated every 2 minutes.
        </p>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <div className="glass-card-static stat-card animate-in animate-delay-1">
          <div className="stat-label">Top 20 Volume</div>
          <div className="stat-value">{formatVolume(totalVol)}</div>
        </div>
        <div className="glass-card-static stat-card animate-in animate-delay-2">
          <div className="stat-label">Top 20 Liquidity</div>
          <div className="stat-value">{formatVolume(totalLiq)}</div>
        </div>
        <div className="glass-card-static stat-card animate-in animate-delay-3">
          <div className="stat-label">Avg Efficiency</div>
          <div
            className="stat-value"
            style={{
              color:
                avgEfficiency < 0.02
                  ? "var(--accent-green)"
                  : "var(--accent-yellow)",
            }}
          >
            {(avgEfficiency * 100).toFixed(2)}¢
          </div>
          <div className="stat-change positive">
            {avgEfficiency < 0.02 ? "Efficient" : "Mispriced"}
          </div>
        </div>
        <div className="glass-card-static stat-card animate-in animate-delay-4">
          <div className="stat-label">Markets Tracked</div>
          <div className="stat-value">{marketLeaderboard.length}</div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card-static animate-in animate-delay-5" style={{ overflow: "auto" }}>
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th style={{ width: "50px" }}>#</th>
              <th>Market</th>
              <th style={{ textAlign: "right" }}>YES</th>
              <th style={{ textAlign: "right" }}>NO</th>
              <th style={{ textAlign: "right" }}>Volume</th>
              <th style={{ textAlign: "right" }}>Liquidity</th>
              <th style={{ textAlign: "right" }}>Efficiency</th>
            </tr>
          </thead>
          <tbody>
            {marketLeaderboard.map((m) => {
              const rankClass =
                m.rank === 1
                  ? "gold"
                  : m.rank === 2
                    ? "silver"
                    : m.rank === 3
                      ? "bronze"
                      : "default";

              return (
                <tr key={m.rank}>
                  <td>
                    <span className={`rank-badge ${rankClass}`}>
                      {m.rank}
                    </span>
                  </td>
                  <td>
                    <a
                      href={`/markets/${m.slug}`}
                      style={{
                        color: "var(--text-primary)",
                        fontFamily: "var(--font-display)",
                        fontSize: "0.85rem",
                        fontWeight: 500,
                      }}
                    >
                      {m.question.length > 60
                        ? m.question.slice(0, 60) + "..."
                        : m.question}
                    </a>
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      color: "var(--accent-green)",
                    }}
                  >
                    {(m.yesPrice * 100).toFixed(1)}¢
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      color: "var(--accent-red)",
                    }}
                  >
                    {(m.noPrice * 100).toFixed(1)}¢
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {formatVolume(m.volume)}
                  </td>
                  <td style={{ textAlign: "right", color: "var(--text-secondary)" }}>
                    {formatVolume(m.liquidity)}
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      color:
                        m.efficiency < 0.02
                          ? "var(--accent-green)"
                          : m.efficiency < 0.05
                            ? "var(--accent-yellow)"
                            : "var(--accent-red)",
                    }}
                  >
                    {(m.efficiency * 100).toFixed(2)}¢
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Info */}
      <div
        className="glass-card-static"
        style={{
          padding: "20px",
          marginTop: "16px",
          borderLeft: "3px solid var(--accent-cyan)",
        }}
      >
        <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
          ℹ️ <strong>Efficiency</strong> measures how close YES + NO prices are to
          100¢. Lower = more efficient market. Markets with high deviation may
          present arbitrage opportunities. Check the{" "}
          <a href="/scanner" style={{ color: "var(--accent-cyan)" }}>
            Scanner
          </a>{" "}
          for detailed analysis.
        </p>
      </div>
    </main>
  );
}
