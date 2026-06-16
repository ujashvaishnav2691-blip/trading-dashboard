# 📈 PulseTrade — Live Trading Dashboard

A professional real-time trading dashboard built with Python Flask + Chart.js featuring live stocks, crypto, and forex data with interactive charts.

![Status](https://img.shields.io/badge/Status-Live-brightgreen) ![Python](https://img.shields.io/badge/Python-3.11-blue) ![Flask](https://img.shields.io/badge/Flask-3.0-lightgrey) ![Charts](https://img.shields.io/badge/Charts-Chart.js-orange)

## 🚀 Live Demo
**[pulsetrade.onrender.com](https://pulsetrade.onrender.com)**

## ✨ Features

### Markets
- 📈 **20 Live Stocks** — AAPL, MSFT, GOOGL, NVDA, TSLA and more
- 🪙 **10 Cryptocurrencies** — BTC, ETH, SOL, ADA, DOGE, XRP and more
- 💱 **8 Forex Pairs** — EUR/USD, GBP/USD, USD/JPY and more
- 📊 **Live Ticker** — Scrolling real-time price ticker at the top

### Charts
- **4 Chart Types** — Line, Area, Bar, Candlestick
- **9 Time Periods** — 30M, 5H, 10H, 1D, 1W, 1M, 3M, 1Y, 5Y
- **Performance Diff Row** — Compare price change across all time periods at once

### UI Features
- 🔍 **Live Search** — Search any stock, crypto, or forex pair
- 🔀 **Grid / List View** — Toggle between card grid and list view
- ⭐ **Watchlist** — Star any asset and track it in one place
- ⚡ **Live Price Flicker** — Prices visually update every 3 seconds
- 🖱️ **Click Any Asset** — Opens full-screen detail modal with live chart

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11, Flask 3.0 |
| Frontend | HTML5, CSS3, Vanilla JS |
| Charts | Chart.js 4.4 |
| Crypto Data | CoinGecko API (free) |
| Stock/Forex Data | Simulated real-time data |
| Hosting | Render.com (free tier) |
| Fonts | Syne, DM Mono |

## 📁 Project Structure
```
trading-dashboard/
├── app.py                  # Flask backend + all API routes
├── requirements.txt        # Python dependencies
├── render.yaml             # Render.com deployment config
├── templates/
│   └── index.html          # Main HTML template
└── static/
    ├── css/style.css       # Full dark theme stylesheet
    └── js/main.js          # All frontend logic
```

## ⚙️ Run Locally

```bash
git clone https://github.com/YOUR_USERNAME/trading-dashboard.git
cd trading-dashboard
pip install -r requirements.txt
python app.py
# Open http://localhost:5000
```

## 🌐 Deploy Free on Render

1. Push repo to GitHub
2. Go to [render.com](https://render.com) → Sign up with GitHub
3. New → Web Service → Connect your repo
4. Render auto-reads `render.yaml`
5. Click **Deploy** — live in 2-3 minutes

## 📊 API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/stocks` | All 20 stocks with price + change |
| `GET /api/crypto` | Top 10 cryptos via CoinGecko |
| `GET /api/forex` | 8 forex pairs |
| `GET /api/history/<symbol>?period=1D` | Price history for chart |
| `GET /api/candles/<symbol>?period=1D` | OHLCV candle data |
| `GET /api/search?q=AAPL` | Search stocks/crypto/forex |

## 👤 Author
**Ujash Vaishnav** — AI Engineer & Full Stack Developer
- Portfolio: [ujashvaishnav2691-blip.github.io/Uv0311](https://ujashvaishnav2691-blip.github.io/Uv0311/)
- LinkedIn: [linkedin.com/in/ujash-vaishnav0311](https://linkedin.com/in/ujash-vaishnav0311)
- Email: ujashvaishnav2691@gmail.com

## 📄 License
MIT — free to use and modify.
