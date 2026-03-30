"use client";

import { useState, useEffect, useCallback } from "react";
import { Market, formatVolume, getMarketPrices } from "@/lib/polymarket";
import Link from "next/link";

const TAGS = [
  "All",
  "Politics",
  "Crypto",
  "Sports",
  "Science",
  "Pop Culture",
  "Business",
  "AI",
];

export default function MarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("All");
  const [sortBy, setSortBy] = useState("volume");
  const [offset, setOffset] = useState(0);
  const limit = 24;

  const fetchMarkets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
        active: "true",
        closed: "false",
        order: sortBy,
        ascending: "false",
      });

      if (search) {
        params.set("_q", search);
      }
      if (activeTag !== "All") {
        params.set("tag_slug", activeTag.toLowerCase().replace(/\s/g, "-"));
      }

      const res = await fetch(
        `/api/markets?${params.toString()}`
      );
      if (res.ok) {
        const data = await res.json();
        setMarkets(data);
      }
    } catch (err) {
      console.error("Failed to fetch markets:", err);
    } finally {
      setLoading(false);
    }
  }, [search, activeTag, sortBy, offset]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchMarkets();
    }, search ? 400 : 0);
    return () => clearTimeout(debounceTimer);
  }, [fetchMarkets, search]);

  return (
    <main className="page-content">
      <div className="page-header animate-in">
        <h1 className="page-title">⊞ Market Explorer</h1>
        <p className="page-subtitle">
          Search and browse every active Polymarket prediction market in real-time.
        </p>
      </div>

      {/* Search */}
      <div className="search-container animate-in animate-delay-1">
        <span className="search-icon">⌕</span>
        <input
          type="text"
          className="search-input"
          placeholder="Search markets... (e.g. bitcoin, election, AI)"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setOffset(0);
          }}
        />
      </div>

      {/* Filters */}
      <div className="filter-tags animate-in animate-delay-2">
        {TAGS.map((tag) => (
          <button
            key={tag}
            className={`filter-tag ${activeTag === tag ? "active" : ""}`}
            onClick={() => {
              setActiveTag(tag);
              setOffset(0);
            }}
          >
            {tag}
          </button>
        ))}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            background: "var(--bg-glass)",
            border: "1px solid var(--border-glass)",
            color: "var(--text-secondary)",
            borderRadius: "20px",
            padding: "6px 14px",
            fontSize: "0.78rem",
            fontFamily: "var(--font-display)",
            outline: "none",
            cursor: "pointer",
          }}
        >
          <option value="volume">Sort: Volume</option>
          <option value="liquidity">Sort: Liquidity</option>
          <option value="startDate">Sort: Newest</option>
          <option value="endDate">Sort: Ending Soon</option>
        </select>
      </div>

      {/* Results */}
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <span className="loading-text">Fetching markets...</span>
        </div>
      ) : markets.length === 0 ? (
        <div className="glass-card-static empty-state">
          <div className="empty-icon">🔍</div>
          <h3 className="empty-title">No markets found</h3>
          <p className="empty-desc">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <>
          <div className="market-grid">
            {markets.map((market, i) => {
              const prices = getMarketPrices(market);
              const vol =
                market.volumeNum || parseFloat(market.volume) || 0;
              const liq =
                market.liquidityNum || parseFloat(market.liquidity) || 0;

              return (
                <Link
                  key={market.id}
                  href={`/markets/${market.id}`}
                >
                  <div
                    className={`glass-card market-card animate-in animate-delay-${Math.min((i % 6) + 1, 6)}`}
                  >
                    <div className="market-card-header">
                      <h3 className="market-question">{market.question}</h3>
                      {market.active && !market.closed && (
                        <div className="market-status">
                          <span className="pulse" />
                          LIVE
                        </div>
                      )}
                    </div>
                    <div className="market-prices">
                      <div className="price-bar yes">
                        <span
                          className="price-fill"
                          style={{ width: `${prices.yes * 100}%` }}
                        />
                        YES {(prices.yes * 100).toFixed(1)}¢
                      </div>
                      <div className="price-bar no">
                        <span
                          className="price-fill"
                          style={{ width: `${prices.no * 100}%` }}
                        />
                        NO {(prices.no * 100).toFixed(1)}¢
                      </div>
                    </div>
                    <div className="market-meta">
                      <span className="market-volume">
                        Vol: {formatVolume(vol)}
                      </span>
                      <span className="market-liquidity">
                        Liq: {formatVolume(liq)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Pagination */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "12px",
              marginTop: "32px",
            }}
          >
            {offset > 0 && (
              <button
                className="filter-tag"
                onClick={() => setOffset(Math.max(0, offset - limit))}
              >
                ← Previous
              </button>
            )}
            {markets.length === limit && (
              <button
                className="filter-tag"
                onClick={() => setOffset(offset + limit)}
              >
                Next →
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}
