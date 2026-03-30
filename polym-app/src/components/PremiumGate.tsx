"use client";

import { useState, useEffect } from "react";

interface PremiumGateProps {
  children: React.ReactNode;
}

const STORAGE_KEY = "polym_premium_key";
const VALID_PREFIX = "POLYM-";

export function isPremiumUser(): boolean {
  if (typeof window === "undefined") return false;
  const key = localStorage.getItem(STORAGE_KEY);
  return key !== null && key.startsWith(VALID_PREFIX);
}

export function validateKey(key: string): boolean {
  // Accept any key starting with POLYM- (you generate these yourself)
  return key.trim().toUpperCase().startsWith(VALID_PREFIX) && key.trim().length >= 10;
}

export default function PremiumGate({ children }: PremiumGateProps) {
  const [isPremium, setIsPremium] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setIsPremium(isPremiumUser());
    setLoading(false);
  }, []);

  const handleUnlock = async () => {
    if (!keyInput.trim()) {
      setError("Please enter a license key.");
      return;
    }

    setVerifying(true);
    setError("");

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: keyInput.trim() }),
      });

      const data = await res.json();

      if (data.valid) {
        localStorage.setItem(STORAGE_KEY, keyInput.trim().toUpperCase());
        setIsPremium(true);
      } else {
        setError(data.error || "Invalid access key. Please try again.");
      }
    } catch (err) {
      setError("Network error. Could not verify key.");
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (isPremium) {
    return <>{children}</>;
  }

  return (
    <main className="page-content">
      <div className="premium-gate">
        {/* Background glow */}
        <div className="premium-glow" />

        {/* Lock icon */}
        <div className="premium-lock">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <h1 className="premium-title">Premium Feature</h1>
        <p className="premium-subtitle">
          The Opportunity Scanner is a premium tool that detects mispriced
          markets, volume spikes, and wide spreads in real-time.
        </p>

        {/* Features */}
        <div className="premium-features">
          <div className="premium-feature">
            <span className="premium-feature-icon">🔴</span>
            <div>
              <strong>Misprice Detection</strong>
              <p>Markets where YES + NO ≠ 100¢</p>
            </div>
          </div>
          <div className="premium-feature">
            <span className="premium-feature-icon">🚀</span>
            <div>
              <strong>Volume Spike Alerts</strong>
              <p>Unusual trading activity detection</p>
            </div>
          </div>
          <div className="premium-feature">
            <span className="premium-feature-icon">📊</span>
            <div>
              <strong>Wide Spread Finder</strong>
              <p>Market-maker opportunities</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="premium-cta-grid">
          <div className="premium-plan">
            <div className="plan-name">Pro Monthly</div>
            <div className="plan-price">€14.99<span className="plan-period">/mo</span></div>
            <a
              href="https://raccy.gumroad.com/l/ljryek"
              target="_blank"
              rel="noopener noreferrer"
              className="premium-buy-btn outline"
            >
              Subscribe
            </a>
          </div>
          
          <div className="premium-plan highlight">
            <div className="plan-badge">Most Popular</div>
            <div className="plan-name">Lifetime Access</div>
            <div className="plan-price">€49.00<span className="plan-period"> one-time</span></div>
            <a
              href="https://raccy.gumroad.com/l/ljryek"
              target="_blank"
              rel="noopener noreferrer"
              className="premium-buy-btn"
            >
              Get Lifetime
            </a>
          </div>
        </div>

        {/* Key Input */}
        <div className="premium-key-section">
          <p className="premium-key-label">Already have a License Key?</p>
          <div className="premium-key-form">
            <input
              type="text"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && !verifying && handleUnlock()}
              placeholder="e.g. 12B3-45C6-78D9-01E2"
              className="premium-key-input"
              disabled={verifying}
            />
            <button onClick={handleUnlock} className="premium-key-btn" disabled={verifying}>
              {verifying ? "Verifying..." : "Unlock →"}
            </button>
          </div>
          {error && <p className="premium-key-error">{error}</p>}
        </div>
      </div>
    </main>
  );
}
