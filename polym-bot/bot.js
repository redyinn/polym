// ═══════════════════════════════════════════════════════
// PolyM Bot — Polymarket Telegram Alert Bot
// Real-time opportunity detection & market intelligence
// ═══════════════════════════════════════════════════════

const TelegramBot = require("node-telegram-bot-api");

// ── Configuration ──
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "YOUR_BOT_TOKEN_HERE";
const CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
const GAMMA_API = "https://gamma-api.polymarket.com";
const CLOB_API = "https://clob.polymarket.com";

// ── Initialize Bot ──
const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const subscribedChats = new Set();
let lastAlertHashes = new Set();

console.log("🤖 PolyM Bot starting...");

// ── Helpers ──

async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${url}`);
  return res.json();
}

function formatVolume(vol) {
  const v = typeof vol === "string" ? parseFloat(vol) : vol;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function formatPrice(price) {
  return `${(price * 100).toFixed(1)}¢`;
}

function parseOutcomePrices(market) {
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

function escapeMarkdown(text) {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, "\\$&");
}

// ── Market Data Fetching ──

async function getTopMarkets() {
  return fetchJSON(`${GAMMA_API}/markets?limit=100&active=true&closed=false`);
}

async function getMarketsByTag(tag) {
  return fetchJSON(
    `${GAMMA_API}/markets?limit=20&active=true&closed=false&tag_slug=${tag}`
  );
}

async function searchMarkets(query) {
  return fetchJSON(
    `${GAMMA_API}/markets?_q=${encodeURIComponent(query)}&limit=10&active=true&closed=false`
  );
}

// ── Opportunity Detection ──

function detectOpportunities(markets) {
  const opportunities = [];

  for (const market of markets) {
    if (!market.active || market.closed) continue;
    const prices = parseOutcomePrices(market);
    const vol = parseFloat(market.volume) || 0;
    const vol24h = parseFloat(market.volume24hr) || 0;

    // Misprice: YES + NO ≠ 100¢
    const totalPrice = prices.yes + prices.no;
    const deviation = Math.abs(totalPrice - 1.0);
    if (deviation > 0.02 && prices.yes > 0 && prices.no > 0) {
      opportunities.push({
        type: "🔴 MISPRICE",
        market,
        prices,
        score: Math.min(Math.round(deviation * 100), 99),
        detail: `YES+NO = ${(totalPrice * 100).toFixed(1)}¢ (should be 100¢)`,
        deviation: (deviation * 100).toFixed(1),
      });
    }

    // Volume Spike: high 24h vol relative to total
    if (vol > 0 && vol24h > 5000) {
      const ratio = vol24h / vol;
      if (ratio > 0.05) {
        opportunities.push({
          type: "🚀 VOLUME SPIKE",
          market,
          prices,
          score: Math.min(Math.round(ratio * 100), 99),
          detail: `24h: ${formatVolume(vol24h)} (${(ratio * 100).toFixed(1)}% of total)`,
          deviation: (ratio * 100).toFixed(1),
        });
      }
    }

    // Big mover: large price change
    const priceChange = market.oneDayPriceChange || market.oneMonthPriceChange;
    if (priceChange && Math.abs(priceChange) > 0.1) {
      opportunities.push({
        type: priceChange > 0 ? "📈 PRICE SURGE" : "📉 PRICE DROP",
        market,
        prices,
        score: Math.min(Math.round(Math.abs(priceChange) * 100), 99),
        detail: `${priceChange > 0 ? "+" : ""}${(priceChange * 100).toFixed(1)}¢ change`,
        deviation: (Math.abs(priceChange) * 100).toFixed(1),
      });
    }
  }

  opportunities.sort((a, b) => b.score - a.score);
  return opportunities.slice(0, 10);
}

// ── Message Formatting ──

function formatMarketMessage(market) {
  const prices = parseOutcomePrices(market);
  const vol = parseFloat(market.volume) || 0;
  const liq = parseFloat(market.liquidity) || 0;

  return (
    `📊 *${escapeMarkdown(market.question)}*\n\n` +
    `✅ YES: \`${formatPrice(prices.yes)}\`  ❌ NO: \`${formatPrice(prices.no)}\`\n` +
    `💰 Vol: \`${formatVolume(vol)}\`  💧 Liq: \`${formatVolume(liq)}\`\n` +
    `🔗 [View on Polymarket](https://polymarket.com/event/${market.slug || market.id})`
  );
}

function formatAlertMessage(opportunities) {
  if (opportunities.length === 0) {
    return "✅ No new opportunities detected right now\\.";
  }

  let msg = "⚡ *PolyM Alert — New Opportunities Detected*\n";
  msg += `━━━━━━━━━━━━━━━━━━━━━\n\n`;

  for (const opp of opportunities.slice(0, 5)) {
    msg += `${opp.type} \\(Score: \`${opp.score}\`\\)\n`;
    msg += `*${escapeMarkdown(opp.market.question.slice(0, 80))}*\n`;
    msg += `✅ YES: \`${formatPrice(opp.prices.yes)}\`  ❌ NO: \`${formatPrice(opp.prices.no)}\`\n`;
    msg += `📋 ${escapeMarkdown(opp.detail)}\n\n`;
  }

  msg += `_Updated: ${new Date().toLocaleTimeString("de-DE")}_`;
  return msg;
}

function formatTopMarketsMessage(markets) {
  let msg = "🔥 *Top Markets by Volume*\n";
  msg += `━━━━━━━━━━━━━━━━━━━━━\n\n`;

  for (let i = 0; i < Math.min(markets.length, 10); i++) {
    const m = markets[i];
    const prices = parseOutcomePrices(m);
    const vol = parseFloat(m.volume) || 0;
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}\\.`;

    msg += `${medal} *${escapeMarkdown(m.question.slice(0, 60))}*\n`;
    msg += `   YES \`${formatPrice(prices.yes)}\` \\| NO \`${formatPrice(prices.no)}\` \\| Vol \`${formatVolume(vol)}\`\n\n`;
  }

  return msg;
}

// ── Bot Commands ──

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  subscribedChats.add(chatId);

  bot.sendMessage(
    chatId,
    `🤖 *Welcome to PolyM Bot\\!*\n\n` +
      `Real\\-time Polymarket intelligence at your fingertips\\.\n\n` +
      `*Commands:*\n` +
      `📊 /markets — Top 10 markets by volume\n` +
      `⚡ /scan — Scan for opportunities now\n` +
      `🔍 /search \\<query\\> — Search markets\n` +
      `📰 /trending — Trending markets\n` +
      `🔔 /alerts on — Enable auto\\-alerts \\(every 5min\\)\n` +
      `🔕 /alerts off — Disable auto\\-alerts\n` +
      `📋 /help — Show this menu\n\n` +
      `_Powered by PolyM Intelligence_`,
    { parse_mode: "MarkdownV2" }
  );
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `🤖 *PolyM Bot Commands*\n\n` +
      `📊 /markets — Top 10 markets\n` +
      `⚡ /scan — Opportunity scanner\n` +
      `🔍 /search \\<query\\> — Search markets\n` +
      `📰 /trending — Trending now\n` +
      `🏷️ /tag \\<tag\\> — Markets by category\n` +
      `   Tags: politics, crypto, sports, ai\n` +
      `🔔 /alerts on — Auto\\-alerts every 5min\n` +
      `🔕 /alerts off — Stop auto\\-alerts`,
    { parse_mode: "MarkdownV2" }
  );
});

bot.onText(/\/markets/, async (msg) => {
  const chatId = msg.chat.id;
  try {
    bot.sendMessage(chatId, "🔄 Fetching top markets...");
    const markets = await getTopMarkets();

    // Sort by volume (descending)
    markets.sort(
      (a, b) => (parseFloat(b.volume) || 0) - (parseFloat(a.volume) || 0)
    );

    const message = formatTopMarketsMessage(markets);
    bot.sendMessage(chatId, message, {
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    bot.sendMessage(chatId, `❌ Error: ${err.message}`);
  }
});

bot.onText(/\/scan/, async (msg) => {
  const chatId = msg.chat.id;
  try {
    bot.sendMessage(chatId, "⚡ Scanning for opportunities...");
    const markets = await getTopMarkets();
    const opportunities = detectOpportunities(markets);
    const message = formatAlertMessage(opportunities);
    bot.sendMessage(chatId, message, {
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    bot.sendMessage(chatId, `❌ Error: ${err.message}`);
  }
});

bot.onText(/\/search (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const query = match[1];
  try {
    bot.sendMessage(chatId, `🔍 Searching "${query}"...`);
    const markets = await searchMarkets(query);

    if (markets.length === 0) {
      bot.sendMessage(chatId, `No markets found for "${query}".`);
      return;
    }

    let message = `🔍 *Search results for "${escapeMarkdown(query)}"*\n\n`;
    for (const m of markets.slice(0, 5)) {
      const prices = parseOutcomePrices(m);
      message += `📊 *${escapeMarkdown(m.question.slice(0, 70))}*\n`;
      message += `   YES \`${formatPrice(prices.yes)}\` \\| NO \`${formatPrice(prices.no)}\`\n\n`;
    }

    bot.sendMessage(chatId, message, {
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    bot.sendMessage(chatId, `❌ Error: ${err.message}`);
  }
});

bot.onText(/\/trending/, async (msg) => {
  const chatId = msg.chat.id;
  try {
    bot.sendMessage(chatId, "📰 Fetching trending markets...");
    const markets = await getTopMarkets();

    // Filter markets with recent activity
    const trending = markets
      .filter((m) => parseFloat(m.volume24hr) > 0)
      .sort(
        (a, b) =>
          (parseFloat(b.volume24hr) || 0) - (parseFloat(a.volume24hr) || 0)
      )
      .slice(0, 8);

    let message = "📰 *Trending Now \\(by 24h Volume\\)*\n";
    message += `━━━━━━━━━━━━━━━━━━━━━\n\n`;

    for (const m of trending) {
      const prices = parseOutcomePrices(m);
      const vol24 = parseFloat(m.volume24hr) || 0;
      message += `🔥 *${escapeMarkdown(m.question.slice(0, 60))}*\n`;
      message += `   YES \`${formatPrice(prices.yes)}\` \\| 24h Vol \`${formatVolume(vol24)}\`\n\n`;
    }

    bot.sendMessage(chatId, message, {
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    bot.sendMessage(chatId, `❌ Error: ${err.message}`);
  }
});

bot.onText(/\/tag (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const tag = match[1].toLowerCase().trim();
  try {
    bot.sendMessage(chatId, `🏷️ Fetching "${tag}" markets...`);
    const markets = await getMarketsByTag(tag);

    if (markets.length === 0) {
      bot.sendMessage(chatId, `No markets found for tag "${tag}".`);
      return;
    }

    let message = `🏷️ *${escapeMarkdown(tag.charAt(0).toUpperCase() + tag.slice(1))} Markets*\n\n`;
    for (const m of markets.slice(0, 8)) {
      const prices = parseOutcomePrices(m);
      message += `📊 *${escapeMarkdown(m.question.slice(0, 60))}*\n`;
      message += `   YES \`${formatPrice(prices.yes)}\` \\| NO \`${formatPrice(prices.no)}\`\n\n`;
    }

    bot.sendMessage(chatId, message, {
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    bot.sendMessage(chatId, `❌ Error: ${err.message}`);
  }
});

// ── Alert System ──

bot.onText(/\/alerts (on|off)/, (msg, match) => {
  const chatId = msg.chat.id;
  if (match[1] === "on") {
    subscribedChats.add(chatId);
    bot.sendMessage(
      chatId,
      "🔔 Auto-alerts enabled! You'll receive opportunity alerts every 5 minutes."
    );
  } else {
    subscribedChats.delete(chatId);
    bot.sendMessage(chatId, "🔕 Auto-alerts disabled.");
  }
});

async function sendAutoAlerts() {
  if (subscribedChats.size === 0) return;

  try {
    const markets = await getTopMarkets();
    const opportunities = detectOpportunities(markets);

    if (opportunities.length === 0) return;

    // Create hash to avoid duplicate alerts
    const currentHash = opportunities
      .map((o) => `${o.market.id}-${o.type}-${o.score}`)
      .join("|");
    if (lastAlertHashes.has(currentHash)) return;
    lastAlertHashes.add(currentHash);

    // Keep only last 50 hashes
    if (lastAlertHashes.size > 50) {
      const arr = [...lastAlertHashes];
      lastAlertHashes = new Set(arr.slice(-25));
    }

    const message = formatAlertMessage(opportunities);
    for (const chatId of subscribedChats) {
      try {
        await bot.sendMessage(chatId, message, {
          parse_mode: "MarkdownV2",
          disable_web_page_preview: true,
        });
      } catch (err) {
        // Remove chat if bot was blocked
        if (err.response && err.response.statusCode === 403) {
          subscribedChats.delete(chatId);
        }
      }
    }
  } catch (err) {
    console.error("Alert error:", err.message);
  }
}

// ── Start Auto-Alert Loop ──
setInterval(sendAutoAlerts, CHECK_INTERVAL);

console.log("✅ PolyM Bot is running!");
console.log(`📡 Auto-alerts every ${CHECK_INTERVAL / 1000}s`);
console.log("💬 Send /start to the bot to begin");
