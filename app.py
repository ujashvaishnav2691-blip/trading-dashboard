from flask import Flask, render_template, jsonify, request
import requests, random, time, math
from datetime import datetime, timedelta

app = Flask(__name__)

COINGECKO = "https://api.coingecko.com/api/v3"

STOCKS = {
    "AAPL": "Apple Inc", "MSFT": "Microsoft", "GOOGL": "Alphabet",
    "AMZN": "Amazon", "NVDA": "NVIDIA", "META": "Meta Platforms",
    "TSLA": "Tesla", "JPM": "JPMorgan", "V": "Visa", "JNJ": "Johnson & Johnson",
    "WMT": "Walmart", "BAC": "Bank of America", "PG": "Procter & Gamble",
    "MA": "Mastercard", "HD": "Home Depot", "DIS": "Disney", "NFLX": "Netflix",
    "PYPL": "PayPal", "INTC": "Intel", "AMD": "AMD"
}

FOREX = {
    "EUR/USD": (1.08, 0.002), "GBP/USD": (1.27, 0.003),
    "USD/JPY": (149.5, 0.5), "AUD/USD": (0.645, 0.002),
    "USD/CHF": (0.897, 0.002), "USD/CAD": (1.362, 0.003),
    "NZD/USD": (0.594, 0.002), "EUR/GBP": (0.853, 0.001)
}

BASE_PRICES = {
    "AAPL": 189.5, "MSFT": 415.2, "GOOGL": 175.8, "AMZN": 201.3,
    "NVDA": 875.4, "META": 520.1, "TSLA": 175.6, "JPM": 215.8,
    "V": 278.9, "JNJ": 158.2, "WMT": 68.5, "BAC": 39.8,
    "PG": 163.4, "MA": 487.2, "HD": 385.6, "DIS": 112.3,
    "NFLX": 618.4, "PYPL": 62.1, "INTC": 43.2, "AMD": 178.9
}

def gen_price(base, volatility=0.002):
    return round(base * (1 + random.uniform(-volatility, volatility)), 4)

def gen_history(base, points, interval_mins=5, volatility=0.015):
    prices, now = [], datetime.now()
    price = base * random.uniform(0.85, 1.15)
    for i in range(points):
        price *= (1 + random.gauss(0, volatility / math.sqrt(points)))
        price = max(price, base * 0.5)
        ts = now - timedelta(minutes=(points - i) * interval_mins)
        prices.append({"t": ts.strftime("%Y-%m-%d %H:%M"), "v": round(price, 4)})
    prices.append({"t": now.strftime("%Y-%m-%d %H:%M"), "v": round(base, 4)})
    return prices

def gen_candles(base, points, interval_mins=30, volatility=0.012):
    candles, now = [], datetime.now()
    price = base * random.uniform(0.9, 1.1)
    for i in range(points):
        o = round(price, 4)
        change = random.gauss(0, volatility)
        c = round(o * (1 + change), 4)
        h = round(max(o, c) * (1 + random.uniform(0, volatility)), 4)
        l = round(min(o, c) * (1 - random.uniform(0, volatility)), 4)
        vol = random.randint(500000, 5000000)
        ts = now - timedelta(minutes=(points - i) * interval_mins)
        candles.append({"t": ts.strftime("%Y-%m-%d %H:%M"), "o": o, "h": h, "l": l, "c": c, "v": vol})
        price = c
    return candles

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/stocks")
def stocks():
    return jsonify([{
        "symbol": sym, "name": name,
        "price": gen_price(BASE_PRICES[sym]),
        "change": round(random.uniform(-3.5, 3.5), 2),
        "volume": random.randint(10000000, 80000000),
        "market_cap": round(BASE_PRICES[sym] * random.randint(5, 30) * 1e9 / 1e9, 2),
        "high": round(BASE_PRICES[sym] * 1.02, 2),
        "low": round(BASE_PRICES[sym] * 0.98, 2)
    } for sym, name in STOCKS.items()])

@app.route("/api/crypto")
def crypto():
    try:
        r = requests.get(f"{COINGECKO}/coins/markets", params={
            "vs_currency": "usd",
            "ids": "bitcoin,ethereum,solana,cardano,dogecoin,ripple,polkadot,chainlink,avalanche-2,uniswap",
            "order": "market_cap_desc", "sparkline": False,
            "price_change_percentage": "24h"
        }, timeout=6)
        data = r.json()
        return jsonify([{
            "symbol": c["symbol"].upper(), "name": c["name"],
            "price": c["current_price"],
            "change": round(c.get("price_change_percentage_24h", 0), 2),
            "market_cap": c["market_cap"], "image": c["image"],
            "volume": c.get("total_volume", 0),
            "high": c.get("high_24h", 0), "low": c.get("low_24h", 0)
        } for c in data])
    except:
        cryptos = [("BTC","Bitcoin",67240),("ETH","Ethereum",3480),("SOL","Solana",182),
                   ("ADA","Cardano",0.58),("DOGE","Dogecoin",0.17),("XRP","Ripple",0.62)]
        return jsonify([{
            "symbol": s, "name": n, "price": gen_price(p, 0.005),
            "change": round(random.uniform(-5, 5), 2),
            "market_cap": p * random.randint(1,20) * 1e9,
            "image": "", "volume": random.randint(1000000000, 50000000000),
            "high": round(p*1.03,2), "low": round(p*0.97,2)
        } for s,n,p in cryptos])

@app.route("/api/forex")
def forex():
    return jsonify([{
        "pair": pair, "price": round(base + random.uniform(-spread, spread), 5),
        "change": round(random.uniform(-0.8, 0.8), 3),
        "bid": round(base - spread/2, 5), "ask": round(base + spread/2, 5),
        "high": round(base + spread*3, 5), "low": round(base - spread*3, 5)
    } for pair, (base, spread) in FOREX.items()])

@app.route("/api/history/<symbol>")
def history(symbol):
    period = request.args.get("period", "1D")
    sym = symbol.upper().replace("-","").replace("/","")
    base = BASE_PRICES.get(sym, 100)
    if sym in ["BTCUSD","BTC"]: base = 67240
    elif sym in ["ETHUSD","ETH"]: base = 3480
    elif sym in ["SOLUSD","SOL"]: base = 182
    elif sym in ["EURUSD"]: base = 1.08
    elif sym in ["GBPUSD"]: base = 1.27

    configs = {
        "30M":  (36,  5,   0.005),
        "5H":   (60,  5,   0.008),
        "10H":  (120, 5,   0.010),
        "1D":   (96,  15,  0.012),
        "1W":   (168, 60,  0.015),
        "1M":   (120, 360, 0.020),
        "3M":   (90,  1440,0.025),
        "1Y":   (252, 1440,0.035),
        "5Y":   (260, 10080,0.045),
    }
    pts, interval, vol = configs.get(period, (96, 15, 0.012))
    return jsonify(gen_history(base, pts, interval, vol))

@app.route("/api/candles/<symbol>")
def candles(symbol):
    period = request.args.get("period","1D")
    sym = symbol.upper().replace("-","").replace("/","")
    base = BASE_PRICES.get(sym, 100)
    if sym in ["BTCUSD","BTC"]: base = 67240
    elif sym in ["ETHUSD","ETH"]: base = 3480
    elif sym in ["EURUSD"]: base = 1.08
    configs = {
        "30M": (48, 1), "5H": (60, 5), "10H": (80, 8),
        "1D": (48, 30), "1W": (84, 120), "1M": (90, 480),
        "3M": (90, 1440), "1Y": (252, 1440), "5Y": (260, 10080)
    }
    pts, interval = configs.get(period, (48, 30))
    return jsonify(gen_candles(base, pts, interval))

@app.route("/api/search")
def search():
    q = request.args.get("q","").upper()
    results = []
    for sym, name in STOCKS.items():
        if q in sym or q in name.upper():
            results.append({"symbol": sym, "name": name, "type": "stock",
                            "price": gen_price(BASE_PRICES[sym]),
                            "change": round(random.uniform(-3,3),2)})
    for pair in FOREX:
        if q in pair.upper():
            base, spread = FOREX[pair]
            results.append({"symbol": pair, "name": pair + " Forex", "type": "forex",
                            "price": round(base,5), "change": round(random.uniform(-0.5,0.5),3)})
    cryptos = [("BTC","Bitcoin"),("ETH","Ethereum"),("SOL","Solana"),
               ("ADA","Cardano"),("DOGE","Dogecoin"),("XRP","Ripple")]
    for sym, name in cryptos:
        if q in sym or q in name.upper():
            base = {"BTC":67240,"ETH":3480,"SOL":182,"ADA":0.58,"DOGE":0.17,"XRP":0.62}.get(sym,1)
            results.append({"symbol": sym, "name": name, "type": "crypto",
                            "price": gen_price(base,0.005),
                            "change": round(random.uniform(-5,5),2)})
    return jsonify(results[:10])

if __name__ == "__main__":
    app.run(debug=True)
