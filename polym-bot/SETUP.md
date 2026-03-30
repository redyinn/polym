# PolyM Bot — Setup Guide

## 1. Telegram Bot erstellen (2 Minuten)

1. Öffne Telegram und suche **@BotFather**
2. Sende `/newbot`
3. Gib einen Namen ein: `PolyM Intelligence Bot`
4. Gib einen Username ein: `polym_intel_bot` (muss eindeutig sein)
5. Du bekommst einen **Token** — kopiere ihn

## 2. Bot konfigurieren

Öffne `bot.js` und ersetze `YOUR_BOT_TOKEN_HERE` mit deinem Token:

```js
const BOT_TOKEN = "123456789:ABCdefGHIjklmNOPqrstUVwxyz";
```

Oder setze eine Umgebungsvariable:
```bash
set TELEGRAM_BOT_TOKEN=dein_token_hier
```

## 3. Bot starten

```bash
cd c:\Users\Ertugrul\Desktop\AI\PolyM\polym-bot
npm install
npm start
```

## 4. Bot testen

Öffne deinen Bot in Telegram und sende:
- `/start` — Begrüßung + Befehlsübersicht
- `/markets` — Top 10 Markets
- `/scan` — Opportunity Scanner
- `/search bitcoin` — Markets suchen
- `/trending` — Trending by 24h Volume
- `/alerts on` — Auto-Alerts aktivieren

## Commands Übersicht

| Befehl | Was es tut |
|---|---|
| `/start` | Begrüßung + Hilfe |
| `/markets` | Top 10 Markets nach Volumen |
| `/scan` | Opportunity Scanner (Misprice, Volume Spikes) |
| `/search <query>` | Markets suchen |
| `/trending` | Trending Markets (24h Volume) |
| `/tag <tag>` | Markets nach Kategorie (politics, crypto, sports) |
| `/alerts on/off` | Auto-Alerts an/aus (alle 5 Min) |
