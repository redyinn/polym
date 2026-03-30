"use client";

import { useState, useEffect } from "react";
import PriceChart from "@/components/PriceChart";
import OrderBookViz from "@/components/OrderBookViz";

interface Props {
  tokenIds: string[];
  conditionId: string;
}

const INTERVALS = [
  { label: "1H", value: "1h" },
  { label: "6H", value: "6h" },
  { label: "1D", value: "1d" },
  { label: "1W", value: "1w" },
  { label: "MAX", value: "max" },
];

export default function MarketDetailClient({ tokenIds, conditionId }: Props) {
  const [priceHistory, setPriceHistory] = useState<{ t: number; p: number }[]>([]);
  const [orderBook, setOrderBook] = useState<{ bids: any[]; asks: any[] } | null>(null);
  const [midpoint, setMidpoint] = useState<string>("");
  const [spread, setSpread] = useState<string>("");
  const [interval, setInterval] = useState("1d");
  const [loading, setLoading] = useState(true);

  const yesTokenId = tokenIds[0];

  useEffect(() => {
    if (!yesTokenId) return;

    async function fetchData() {
      setLoading(true);
      try {
        // Fetch price history
        const histRes = await fetch(
          `https://clob.polymarket.com/prices-history?market=${yesTokenId}&interval=${interval}&fidelity=60`
        );
        if (histRes.ok) {
          const histData = await histRes.json();
          setPriceHistory(histData.history || []);
        }

        // Fetch order book
        const bookRes = await fetch(
          `https://clob.polymarket.com/book?token_id=${yesTokenId}`
        );
        if (bookRes.ok) {
          const bookData = await bookRes.json();
          setOrderBook(bookData);
        }

        // Fetch midpoint
        const midRes = await fetch(
          `https://clob.polymarket.com/midpoint?token_id=${yesTokenId}`
        );
        if (midRes.ok) {
          const midData = await midRes.json();
          setMidpoint(midData.mid || "");
        }

        // Fetch spread
        const spreadRes = await fetch(
          `https://clob.polymarket.com/spread?token_id=${yesTokenId}`
        );
        if (spreadRes.ok) {
          const spreadData = await spreadRes.json();
          setSpread(spreadData.spread || "");
        }
      } catch (err) {
        console.error("Failed to fetch market detail data:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [yesTokenId, interval]);

  if (!yesTokenId) {
    return (
      <div className="glass-card-static empty-state">
        <div className="empty-icon">📊</div>
        <h3 className="empty-title">No CLOB data</h3>
        <p className="empty-desc">This market doesn&apos;t have orderbook data available.</p>
      </div>
    );
  }

  return (
    <div className="detail-grid animate-in animate-delay-4">
      {/* Main: Chart */}
      <div className="detail-main">
        <div className="glass-card-static chart-container">
          <div className="chart-header">
            <h3 className="section-title" style={{ fontSize: "0.95rem" }}>
              📈 Price History (YES)
            </h3>
            <div className="chart-intervals">
              {INTERVALS.map((int) => (
                <button
                  key={int.value}
                  className={`chart-interval ${interval === int.value ? "active" : ""}`}
                  onClick={() => setInterval(int.value)}
                >
                  {int.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="loading-container" style={{ padding: "60px" }}>
              <div className="loading-spinner" />
              <span className="loading-text">Loading chart...</span>
            </div>
          ) : (
            <PriceChart data={priceHistory} />
          )}
        </div>

        {/* Spread Info */}
        {(midpoint || spread) && (
          <div className="glass-card-static" style={{ padding: "20px" }}>
            <div style={{ display: "flex", gap: "24px" }}>
              {midpoint && (
                <div>
                  <div className="detail-meta-label">Midpoint</div>
                  <div
                    className="detail-meta-value"
                    style={{ color: "var(--accent-cyan)" }}
                  >
                    {(parseFloat(midpoint) * 100).toFixed(2)}¢
                  </div>
                </div>
              )}
              {spread && (
                <div>
                  <div className="detail-meta-label">Spread</div>
                  <div
                    className="detail-meta-value"
                    style={{
                      color:
                        parseFloat(spread) > 0.05
                          ? "var(--accent-yellow)"
                          : "var(--accent-green)",
                    }}
                  >
                    {(parseFloat(spread) * 100).toFixed(2)}¢
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sidebar: Order Book */}
      <div className="detail-sidebar">
        <div className="glass-card-static">
          <div style={{ padding: "16px 16px 0" }}>
            <h3 className="section-title" style={{ fontSize: "0.95rem" }}>
              📋 Order Book
            </h3>
          </div>
          {loading ? (
            <div className="loading-container" style={{ padding: "40px" }}>
              <div className="loading-spinner" />
            </div>
          ) : orderBook ? (
            <OrderBookViz
              bids={orderBook.bids || []}
              asks={orderBook.asks || []}
              midpoint={midpoint}
            />
          ) : (
            <div className="empty-state" style={{ padding: "30px" }}>
              <p className="empty-desc">No order book data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
