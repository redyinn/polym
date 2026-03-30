"use client";

import { OrderBookEntry } from "@/lib/polymarket";

interface OrderBookVizProps {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  midpoint?: string;
}

export default function OrderBookViz({ bids, asks, midpoint }: OrderBookVizProps) {
  const maxBidSize = Math.max(...bids.map((b) => parseFloat(b.size)), 1);
  const maxAskSize = Math.max(...asks.map((a) => parseFloat(a.size)), 1);
  const maxSize = Math.max(maxBidSize, maxAskSize);

  const topBids = bids.slice(0, 8);
  const topAsks = asks.slice(0, 8);

  return (
    <div className="orderbook">
      <div className="orderbook-header">
        <span>Size</span>
        <span>Bid</span>
        <span>Ask</span>
        <span>Size</span>
      </div>

      <div className="orderbook-rows">
        {topBids.map((bid, i) => (
          <div key={`bid-${i}`} className="orderbook-row bid">
            <span className="size">{parseFloat(bid.size).toFixed(0)}</span>
            <span
              className="fill"
              style={{ width: `${(parseFloat(bid.size) / maxSize) * 50}%` }}
            />
            <span className="price">{(parseFloat(bid.price) * 100).toFixed(1)}¢</span>
          </div>
        ))}
      </div>

      {midpoint && (
        <div className="orderbook-mid">
          Mid: {(parseFloat(midpoint) * 100).toFixed(2)}¢
        </div>
      )}

      <div className="orderbook-rows">
        {topAsks.map((ask, i) => (
          <div key={`ask-${i}`} className="orderbook-row ask">
            <span className="price">{(parseFloat(ask.price) * 100).toFixed(1)}¢</span>
            <span
              className="fill"
              style={{ width: `${(parseFloat(ask.size) / maxSize) * 50}%` }}
            />
            <span className="size">{parseFloat(ask.size).toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
