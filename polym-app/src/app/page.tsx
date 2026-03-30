import { getMarkets, formatVolume, detectOpportunities } from "@/lib/polymarket";
import MarketCard from "@/components/MarketCard";
import Link from "next/link";

export const revalidate = 60;

export default async function HomePage() {
  // Fetch data in parallel
  const [hotMarkets, recentMarkets] = await Promise.all([
    getMarkets({ limit: 100, active: true, closed: false, order: "volume", ascending: false }).catch(() => []),
    getMarkets({ limit: 12, active: true, closed: false, order: "startDate", ascending: false }).catch(() => []),
  ]);

  const topByVolume = hotMarkets.slice(0, 6);
  const opportunities = detectOpportunities(hotMarkets).slice(0, 5);

  // Stats
  const totalVolume = hotMarkets.reduce((sum, m) => sum + (m.volumeNum || parseFloat(m.volume) || 0), 0);
  const totalMarkets = hotMarkets.length;
  const avgPrice = hotMarkets.length > 0
    ? hotMarkets.reduce((sum, m) => {
        try {
          const p = JSON.parse(m.outcomePrices || "[]");
          return sum + (parseFloat(p[0]) || 0);
        } catch { return sum; }
      }, 0) / hotMarkets.length
    : 0;

  return (
    <main className="page-content">
      {/* Ambient 3D Glow Layer */}
      <div className="ambient-glow"></div>

      {/* Hero Section */}
      <div className="hero-section perspective-wrapper stagger-1">
        <div className="hero-content">
          <h1 className="hero-title">
            Find the Hidden Edge on <span className="highlight-text" style={{ background: 'transparent' }}>Polymarket</span>
          </h1>
          <div className="hero-description">
            <p>
              <strong>Polymarket</strong> is the world's largest prediction market where billions of dollars are traded daily. 
              Because these markets are driven by human emotion and crowd psychology, they are often incredibly inefficient.
            </p>
            <p style={{ marginTop: '12px' }}>
              <strong>PolyM</strong> is a professional intelligence scanner. Our algorithms tap directly into live open-source order books 24/7 to detect <strong>Arbitrage</strong> (risk-free profit gaps) and <strong>Mispriced Markets</strong> before the crowd reacts.
            </p>
          </div>
          <div className="hero-actions">
            <Link href="/scanner" className="primary-btn">Unlock Scanner</Link>
            <Link href="/markets" className="secondary-btn">Explore Free Data</Link>
          </div>
        </div>

        {/* Neon 3D Hologram Art (Stitch Vibe) */}
        <div className="hero-hologram animate-float">
          <svg viewBox="0 0 400 400" className="neon-poly">
            <defs>
              <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="15" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <path d="M100,50 L300,100 L300,300 L100,250 Z" fill="none" stroke="rgba(0, 212, 255, 0.8)" strokeWidth="6" filter="url(#neon-glow)"/>
            <path d="M100,50 L200,175 L100,250" fill="none" stroke="rgba(0, 212, 255, 0.5)" strokeWidth="4" />
            <path d="M300,100 L200,175 L300,300" fill="none" stroke="rgba(0, 212, 255, 0.5)" strokeWidth="4" />
          </svg>
          <div className="floating-cube cube-sm" style={{ top: '10%', left: '20%' }}></div>
          <div className="floating-cube cube-md" style={{ bottom: '20%', right: '10%' }}></div>
          <div className="floating-cube cube-lg" style={{ top: '50%', left: '-10%' }}></div>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid perspective-wrapper">
        <div className="glass-card-static stat-card stagger-2">
          <div className="stat-label">Active Markets</div>
          <div className="stat-value">{totalMarkets}+</div>
        </div>
        <div className="glass-card-static stat-card stagger-3">
          <div className="stat-label">Total Volume</div>
          <div className="stat-value">{formatVolume(totalVolume)}</div>
        </div>
        <div className="glass-card-static stat-card stagger-4">
          <div className="stat-label">Avg YES Price</div>
          <div className="stat-value">{(avgPrice * 100).toFixed(1)}¢</div>
        </div>
        <div className="glass-card-static stat-card stagger-5">
          <div className="stat-label">Opportunities</div>
          <div className="stat-value" style={{ color: "var(--accent-green)" }}>
            {opportunities.length}
          </div>
        </div>
      </div>

      {/* Opportunities */}
      {opportunities.length > 0 && (
        <div className="section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="icon">⚡</span> Detected Opportunities
            </h2>
            <Link href="/scanner" className="section-action">
              View All →
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {opportunities.map((opp, i) => {
              const isBlurred = i >= 2;
              return (
                <div key={i} className={`opportunity-wrapper ${isBlurred ? "blurred-wrapper" : ""}`}>
                  <Link href={isBlurred ? "/scanner" : `/markets/${opp.market.id}`} className={isBlurred ? "blurred-link" : ""}>
                    <div className={`glass-card opportunity-card stagger-${Math.min(i + 2, 5)}`} style={{ transformStyle: 'preserve-3d', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', padding: 0, minHeight: '180px' }}>
                      
                      {/* Blurred Data Content (Must be first in DOM so overlay sits on top) */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 24px', alignItems: 'center', width: '100%', filter: isBlurred ? 'blur(12px) grayscale(50%)' : 'none', opacity: isBlurred ? 0.7 : 1, pointerEvents: isBlurred ? 'none' : 'auto', userSelect: isBlurred ? 'none' : 'auto' }}>
                        <div style={{ display: 'flex', gap: '20px', flex: 1, alignItems: 'center' }}>
                          <div style={{ width: '56px', height: '56px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.5)', borderRadius: '8px', color: '#10b981', flexShrink: 0, boxShadow: '0 0 15px rgba(16,185,129,0.2)' }}>
                            <span style={{ fontSize: '0.55rem', fontWeight: 800, letterSpacing: '0.05em' }}>{opp.type === 'volume' ? 'VOLUME' : opp.type.toUpperCase()}</span>
                            <span style={{ fontSize: '1.2rem', fontWeight: 800 }}>{opp.score}</span>
                          </div>
                          
                          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#f8fafc', marginBottom: '6px', lineHeight: '1.4' }}>
                              {isBlurred ? "Hidden Market Opportunity (AI Detected)" : opp.market.question}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              {isBlurred ? "Premium analytics strictly locked. Unlock to view realtime edge." : opp.detail}
                            </div>
                          </div>
                        </div>

                        <div style={{ color: opp.type === "misprice" ? "#eab308" : opp.type === "spread" ? "#06b6d4" : "#c084fc", fontWeight: 800, fontSize: '1.15rem', display: 'flex', alignItems: 'center', flexShrink: 0, textShadow: '0 0 15px currentColor' }}>
                          {isBlurred ? "$??.?K" : opp.value}
                        </div>
                      </div>

                      {/* Crystal Clear Lock Overlay (Renders on TOP of the blurred data) */}
                      {isBlurred && (
                        <div className="premium-overlay" style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,15,28,0.7)', transition: 'all 0.3s ease', padding: '24px 0' }}>
                          <div style={{ fontSize: '1.8rem', marginBottom: '12px', filter: 'drop-shadow(0 0 15px rgba(234,179,8,0.8))' }}>🔒</div>
                          <div style={{ fontWeight: 800, color: '#fff', fontSize: '1.15rem', marginBottom: '16px', letterSpacing: '0.03em', textShadow: '0 0 15px rgba(0,0,0,0.8)' }}>Premium Opportunity Hidden</div>
                          <div style={{ background: 'linear-gradient(135deg, #00d4ff, #c084fc)', color: '#fff', padding: '12px 36px', borderRadius: '8px', fontWeight: 800, fontSize: '1rem', letterSpacing: '0.05em', boxShadow: '0 4px 25px rgba(0,212,255,0.4)', border: '1px solid rgba(255,255,255,0.2)' }}>Unlock Scanner</div>
                        </div>
                      )}

                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Hot Markets */}
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">
            <span className="icon">🔥</span> Top Markets by Volume
          </h2>
          <Link href="/markets" className="section-action">
            Explore All →
          </Link>
        </div>
        <div className="market-grid perspective-wrapper">
          {topByVolume.map((market, i) => (
            <MarketCard key={market.id} market={market} index={i} />
          ))}
        </div>
      </div>

      {/* Recent Markets */}
      {recentMarkets.filter(m => (m.volumeNum || parseFloat(m.volume) || 0) >= 100).length > 0 && (
        <div className="section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="icon">✦</span> Recently Created
            </h2>
          </div>
          <div className="market-grid perspective-wrapper">
            {recentMarkets.filter(m => (m.volumeNum || parseFloat(m.volume) || 0) >= 100).slice(0, 6).map((market, i) => (
              <MarketCard key={market.id} market={market} index={i} />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
