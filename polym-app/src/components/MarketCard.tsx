"use client";

import Link from "next/link";
import { Market, getMarketPrices, formatVolume } from "@/lib/polymarket";

interface MarketCardProps {
  market: Market;
  index?: number;
}

export default function MarketCard({ market, index = 0 }: MarketCardProps) {
  const prices = getMarketPrices(market);
  const vol = market.volumeNum || parseFloat(market.volume) || 0;
  const liq = market.liquidityNum || parseFloat(market.liquidity) || 0;

  return (
    <Link href={`/markets/${market.id}`}>
      <div
        className={`glass-card market-card animate-in animate-delay-${Math.min(index + 1, 6)}`}
        style={{ padding: '20px', display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '12px' }}>
            <h3 className="market-question" style={{ margin: 0, fontSize: '0.95rem', lineHeight: '1.4', fontWeight: 600 }}>{market.question}</h3>
            {market.active && !market.closed && (
              <div className="market-status" style={{ flexShrink: 0, fontSize: '0.7rem', padding: '2px 8px', background: 'rgba(16,185,129,0.15)', color: '#10b981', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800 }}>
                <span className="pulse" style={{ width: '6px', height: '6px', background: '#10b981', borderRadius: '50%' }} />
                LIVE
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <div style={{ flex: 1, padding: '10px 4px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.4)', borderRadius: '6px', textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
              YES {(prices.yes * 100).toFixed(1)}¢
            </div>
            <div style={{ flex: 1, padding: '10px 4px', background: 'rgba(244,63,94,0.1)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.4)', borderRadius: '6px', textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
              NO {(prices.no * 100).toFixed(1)}¢
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.05em' }}>
          <span>Vol: {vol >= 1000 ? `$${(vol/1000).toFixed(1)}K` : `$${vol.toFixed(0)}`}</span>
          <span>Liq: {liq >= 1000 ? `$${(liq/1000).toFixed(1)}K` : `$${liq.toFixed(0)}`}</span>
        </div>
      </div>
    </Link>
  );
}
