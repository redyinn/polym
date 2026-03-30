"use client";

import { useState, useEffect } from "react";
import PremiumGate from "@/components/PremiumGate";
import Link from "next/link";

interface Market {
  id: string;
  question: string;
  slug?: string;
  active?: boolean;
  closed?: boolean;
  outcomePrices?: string;
  volume?: string;
  volume24hr?: string;
  liquidity?: string;
  volumeNum?: number;
  liquidityNum?: number;
  spread?: number;
  bestBid?: number;
  bestAsk?: number;
  oneDayPriceChange?: number;
}

interface Opportunity {
  type: "misprice" | "spread" | "volume";
  market: Market;
  score: number;
  detail: string;
  value: string;
}

function parseMarketPrices(market: Market) {
  try {
    const prices = JSON.parse(market.outcomePrices || "[]");
    return {
      yes: parseFloat(prices[0]) || 0,
      no: parseFloat(prices[1]) || 0,
    };
  } catch {
    return { yes: 0, no: 0 };
  }
}

function formatVolume(vol: number): string {
  if (vol >= 1_000_000) return `$${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `$${(vol / 1_000).toFixed(1)}K`;
  return `$${vol.toFixed(0)}`;
}

function detectOpportunities(markets: Market[]): Opportunity[] {
  const opportunities: Opportunity[] = [];

  for (const market of markets) {
    if (!market.active || market.closed) continue;
    const prices = parseMarketPrices(market);
    const vol = market.volumeNum || parseFloat(market.volume || "0") || 0;
    const vol24h = parseFloat(market.volume24hr || "0") || 0;

    // Misprice
    const totalPrice = prices.yes + prices.no;
    const deviation = Math.abs(totalPrice - 1.0);
    if (deviation > 0.02 && prices.yes > 0 && prices.no > 0) {
      opportunities.push({
        type: "misprice",
        market,
        score: Math.min(Math.round(deviation * 100), 99),
        detail: `YES+NO = ${(totalPrice * 100).toFixed(1)}¢ (should be 100¢, deviation: ${(deviation * 100).toFixed(1)}¢)`,
        value: `${(deviation * 100).toFixed(1)}¢`,
      });
    }

    // Spread
    const spread = market.spread || 0;
    if (spread > 0.03 && vol > 1000) {
      opportunities.push({
        type: "spread",
        market,
        score: Math.min(Math.round(spread * 100), 99),
        detail: `Spread: ${(spread * 100).toFixed(1)}¢ (bid-ask gap)`,
        value: `${(spread * 100).toFixed(1)}¢`,
      });
    }

    // Volume spike
    if (vol > 0 && vol24h > 1000) {
      const ratio = vol24h / Math.max(vol, 1);
      if (ratio > 0.05) {
        opportunities.push({
          type: "volume",
          market,
          score: Math.min(Math.round(ratio * 100), 99),
          detail: `24h vol: ${formatVolume(vol24h)} (${(ratio * 100).toFixed(1)}% of total)`,
          value: formatVolume(vol24h),
        });
      }
    }
  }

  opportunities.sort((a, b) => b.score - a.score);
  return opportunities;
}

function ScannerContent() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/markets?limit=100&active=true&closed=false");
        if (res.ok) {
          const data = await res.json();
          setMarkets(data);
          setOpportunities(detectOpportunities(data));
        }
      } catch (err) {
        console.error("Scanner fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
    // Auto-refresh every 60 seconds
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, []);

  const misprices = opportunities.filter((o) => o.type === "misprice");
  const spreads = opportunities.filter((o) => o.type === "spread");
  const volumeSpikes = opportunities.filter((o) => o.type === "volume");

  const sections = [
    {
      title: "💰 Mispriced Markets",
      subtitle: "Markets where YES + NO ≠ 100¢ — potential arbitrage",
      items: misprices,
      color: "var(--accent-yellow)",
    },
    {
      title: "📊 Wide Spreads",
      subtitle: "Markets with unusually wide bid-ask spreads — market maker opportunity",
      items: spreads,
      color: "var(--accent-cyan)",
    },
    {
      title: "🚀 Volume Spikes",
      subtitle: "Markets with high recent trading activity relative to total volume",
      items: volumeSpikes,
      color: "var(--accent-purple)",
    },
  ];

  return (
    <main className="page-content">
      <div className="page-header animate-in">
        <h1 className="page-title">⚡ Opportunity Scanner</h1>
        <p className="page-subtitle">
          AI-powered detection of market inefficiencies, mispriced outcomes, and
          volume anomalies. Auto-refreshes every 60 seconds.
        </p>
        <div className="premium-badge-inline">⭐ PREMIUM</div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <span className="loading-text">Scanning 100 markets...</span>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="stat-grid">
            <div className="glass-card-static stat-card animate-in animate-delay-1">
              <div className="stat-label">Total Opportunities</div>
              <div className="stat-value" style={{ color: "var(--accent-green)" }}>
                {opportunities.length}
              </div>
            </div>
            <div className="glass-card-static stat-card animate-in animate-delay-2">
              <div className="stat-label">Mispriced</div>
              <div className="stat-value" style={{ color: "var(--accent-yellow)" }}>
                {misprices.length}
              </div>
            </div>
            <div className="glass-card-static stat-card animate-in animate-delay-3">
              <div className="stat-label">Wide Spreads</div>
              <div className="stat-value" style={{ color: "var(--accent-cyan)" }}>
                {spreads.length}
              </div>
            </div>
            <div className="glass-card-static stat-card animate-in animate-delay-4">
              <div className="stat-label">Volume Spikes</div>
              <div className="stat-value" style={{ color: "var(--accent-purple)" }}>
                {volumeSpikes.length}
              </div>
            </div>
          </div>

          {/* Sections */}
          {sections.map((section, sIdx) => (
            <div key={sIdx} className="section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">{section.title}</h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "4px" }}>
                    {section.subtitle}
                  </p>
                </div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: section.color }}>
                  {section.items.length} found
                </span>
              </div>

              {section.items.length === 0 ? (
                <div className="glass-card-static empty-state" style={{ padding: "32px" }}>
                  <div className="empty-icon">✓</div>
                  <p className="empty-desc">No opportunities detected in this category right now.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {section.items.map((opp, i) => (
                    <Link key={i} href={`/markets/${opp.market.id}`}>
                      <div className={`glass-card opportunity-card animate-in animate-delay-${Math.min((i % 6) + 1, 6)}`}>
                        <div className={`opp-score ${opp.score >= 15 ? "high" : opp.score >= 8 ? "medium" : "low"}`}>
                          {opp.score}
                        </div>
                        <div className="opp-content">
                          <div className={`opp-type ${opp.type}`}>{opp.type.toUpperCase()}</div>
                          <div className="opp-question">{opp.market.question}</div>
                          <div className="opp-detail">{opp.detail}</div>
                        </div>
                        <div className="opp-value" style={{ color: section.color }}>
                          {opp.value}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Disclaimer */}
          <div
            className="glass-card-static"
            style={{ padding: "20px", marginTop: "16px", borderLeft: "3px solid var(--accent-yellow)" }}
          >
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              ⚠️ <strong>Disclaimer:</strong> Opportunities are detected algorithmically
              and do not constitute financial advice. Always do your own research
              before trading.
            </p>
          </div>
        </>
      )}
    </main>
  );
}

export default function ScannerPage() {
  return (
    <PremiumGate>
      <ScannerContent />
    </PremiumGate>
  );
}
