// State
let currentView = 'grid';
let stocksData = [], cryptoData = [], forexData = [];
let watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
let currentSymbol = null, currentType = null;
let currentPeriod = '1D', currentChartType = 'line';
let detailChart = null;
let refreshInterval = null;

// Color map for icons
const iconColors = {
  AAPL:'#555',MSFT:'#00a4ef',GOOGL:'#4285f4',AMZN:'#ff9900',NVDA:'#76b900',
  META:'#1877f2',TSLA:'#cc0000',JPM:'#005eb8',V:'#1a1f71',NFLX:'#e50914',
  BTC:'#f7931a',ETH:'#627eea',SOL:'#9945ff',ADA:'#0033ad',DOGE:'#c2a633',
  XRP:'#00aae4',DOT:'#e6007a',LINK:'#2a5ada',AVAX:'#e84142',UNI:'#ff007a'
};

// FORMAT HELPERS
function fmt(n, decimals=2) {
  if (n === undefined || n === null || isNaN(n)) return '--';
  if (n >= 1e12) return '$' + (n/1e12).toFixed(2) + 'T';
  if (n >= 1e9) return '$' + (n/1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n/1e6).toFixed(2) + 'M';
  if (n >= 1000) return '$' + n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  return '$' + parseFloat(n).toFixed(decimals > 4 ? 4 : decimals);
}

function fmtVol(n) {
  if (!n) return '--';
  if (n >= 1e9) return (n/1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n/1e6).toFixed(2) + 'M';
  return n.toLocaleString();
}

function fmtPrice(p, type) {
  if (!p) return '--';
  if (type === 'forex') return parseFloat(p).toFixed(5);
  if (p < 1) return '$' + parseFloat(p).toFixed(4);
  return '$' + parseFloat(p).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
}

function iconEl(sym, img) {
  const col = iconColors[sym] || '#58a6ff';
  if (img) return `<img src="${img}" onerror="this.style.display='none'" />`;
  return `<div style="width:28px;height:28px;border-radius:50%;background:${col}22;color:${col};display:flex;align-items:center;justify-content:center;font-size:.55rem;font-weight:800">${sym.slice(0,3)}</div>`;
}

// CLOCK
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent =
    now.toLocaleTimeString('en-GB', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
}
setInterval(updateClock, 1000); updateClock();

// NAVIGATION
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
    if (btn.dataset.page === 'watchlist') renderWatchlist();
  });
});

// Wrap pages
const main = document.getElementById('main-content');
const pagesWrap = document.createElement('div');
pagesWrap.className = 'pages-wrap';
['page-markets','page-stocks','page-crypto','page-forex','page-watchlist'].forEach(id => {
  pagesWrap.appendChild(document.getElementById(id));
});
main.appendChild(pagesWrap);

// VIEW TOGGLE
function setView(v) {
  currentView = v;
  document.getElementById('grid-btn').classList.toggle('active', v === 'grid');
  document.getElementById('list-btn').classList.toggle('active', v === 'list');
  renderAll();
}

// TICKER
function buildTicker(stocks, cryptos, forex) {
  const items = [
    ...stocks.slice(0,8).map(s => ({sym:s.symbol, price:s.price, change:s.change})),
    ...cryptos.slice(0,5).map(c => ({sym:c.symbol, price:c.price, change:c.change})),
    ...forex.slice(0,4).map(f => ({sym:f.pair, price:f.price, change:f.change}))
  ];
  const html = [...items,...items].map(i =>
    `<span class="tick-item">
      <span class="tick-sym">${i.sym}</span>
      <span class="tick-price">${typeof i.price === 'number' ? (i.price < 10 ? i.price.toFixed(4) : i.price.toFixed(2)) : '--'}</span>
      <span class="tick-chg ${i.change >= 0 ? 'up':'down'}">${i.change >= 0 ? '+':''}${parseFloat(i.change).toFixed(2)}%</span>
    </span>`
  ).join('<span style="color:var(--border2);margin:0 .5rem">|</span>');
  document.getElementById('ticker-inner').innerHTML = html;
}

// CARD BUILDER
function buildCard(item, type) {
  const up = parseFloat(item.change) >= 0;
  const isStarred = watchlist.includes(item.symbol || item.pair);
  const sym = item.symbol || item.pair;
  const price = fmtPrice(item.price, type);
  const chgDisplay = (up ? '+' : '') + parseFloat(item.change).toFixed(type === 'forex' ? 3 : 2) + (type === 'forex' ? '' : '%');

  if (currentView === 'grid') {
    return `<div class="asset-card" onclick="openDetail('${sym}','${type}',${JSON.stringify(item).replace(/"/g,'&quot;')})">
      <button class="star-btn ${isStarred?'starred':''}" onclick="event.stopPropagation();toggleWatch('${sym}')" title="Add to watchlist">★</button>
      <div class="card-top">
        <div class="card-info">
          ${item.image ? `<div class="card-icon"><img src="${item.image}" /></div>` : `<div class="card-icon" style="background:${(iconColors[sym]||'#58a6ff')}22;color:${iconColors[sym]||'#58a6ff'}">${sym.slice(0,3)}</div>`}
          <div>
            <div class="card-sym">${sym}</div>
            <div class="card-name">${(item.name||'').slice(0,14)}</div>
          </div>
        </div>
        <span class="badge ${up?'up':'down'}">${chgDisplay}</span>
      </div>
      <div class="card-price">${price}</div>
      <div class="card-sub">Vol: ${fmtVol(item.volume)}</div>
    </div>`;
  } else {
    return `<div class="asset-row" onclick="openDetail('${sym}','${type}',${JSON.stringify(item).replace(/"/g,'&quot;')})">
      ${item.image ? `<div class="row-icon"><img src="${item.image}" /></div>` : `<div class="row-icon" style="background:${(iconColors[sym]||'#58a6ff')}22;color:${iconColors[sym]||'#58a6ff'}">${sym.slice(0,3)}</div>`}
      <div><div class="row-sym">${sym}</div><div class="row-name">${item.name||''}</div></div>
      <div class="row-price">${price}</div>
      <div class="row-chg ${up?'up':'down'}">${chgDisplay}</div>
      <div class="row-vol">${fmtVol(item.volume)}</div>
      <button class="star-btn ${isStarred?'starred':''}" onclick="event.stopPropagation();toggleWatch('${sym}')" title="Watchlist">★</button>
    </div>`;
  }
}

// RENDER FUNCTIONS
function renderAll() {
  renderMarkets(); renderStocks(stocksData); renderCrypto(cryptoData); renderForex(forexData);
}

function renderMarkets() {
  const mixed = [
    ...stocksData.slice(0,5).map(s => ({...s, _type:'stock'})),
    ...cryptoData.slice(0,3).map(c => ({...c, _type:'crypto'})),
    ...forexData.slice(0,2).map(f => ({...f, _type:'forex'}))
  ];
  const g = document.getElementById('markets-grid');
  g.className = 'asset-container ' + (currentView === 'grid' ? 'grid-view' : 'list-view');
  g.innerHTML = mixed.map(a => buildCard(a, a._type)).join('');
}

let _allStocks = [];
function renderStocks(data) {
  _allStocks = data;
  const g = document.getElementById('stocks-grid');
  g.className = 'asset-container ' + (currentView === 'grid' ? 'grid-view' : 'list-view');
  g.innerHTML = data.map(s => buildCard(s, 'stock')).join('');
}

function filterStocks(type, btn) {
  document.querySelectorAll('#page-stocks .fbtn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (type === 'all') renderStocks(_allStocks);
  else if (type === 'up') renderStocks(_allStocks.filter(s => s.change >= 0));
  else renderStocks(_allStocks.filter(s => s.change < 0));
}

let _allCrypto = [];
function renderCrypto(data) {
  _allCrypto = data;
  const g = document.getElementById('crypto-grid');
  g.className = 'asset-container ' + (currentView === 'grid' ? 'grid-view' : 'list-view');
  g.innerHTML = data.map(c => buildCard(c, 'crypto')).join('');
}

function filterCrypto(type, btn) {
  document.querySelectorAll('#page-crypto .fbtn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (type === 'all') renderCrypto(_allCrypto);
  else if (type === 'up') renderCrypto(_allCrypto.filter(c => c.change >= 0));
  else renderCrypto(_allCrypto.filter(c => c.change < 0));
}

function renderForex(data) {
  const g = document.getElementById('forex-grid');
  g.className = 'asset-container ' + (currentView === 'grid' ? 'grid-view' : 'list-view');
  g.innerHTML = data.map(f => buildCard(f, 'forex')).join('');
}

function renderWatchlist() {
  const wg = document.getElementById('watchlist-grid');
  const we = document.getElementById('watchlist-empty');
  const all = [
    ...stocksData.map(s => ({...s, _type:'stock'})),
    ...cryptoData.map(c => ({...c, _type:'crypto'})),
    ...forexData.map(f => ({...f, _type:'forex'}))
  ];
  const items = all.filter(a => watchlist.includes(a.symbol || a.pair));
  we.style.display = items.length ? 'none' : 'block';
  wg.className = 'asset-container ' + (currentView === 'grid' ? 'grid-view' : 'list-view');
  wg.innerHTML = items.map(a => buildCard(a, a._type)).join('');
}

// WATCHLIST
function toggleWatch(sym) {
  const idx = watchlist.indexOf(sym);
  if (idx >= 0) watchlist.splice(idx, 1);
  else watchlist.push(sym);
  localStorage.setItem('watchlist', JSON.stringify(watchlist));
  renderAll();
}

// DETAIL MODAL
function openDetail(sym, type, data) {
  currentSymbol = sym; currentType = type;
  document.getElementById('modal-overlay').classList.add('open');
  const col = iconColors[sym] || '#58a6ff';
  document.getElementById('modal-avatar').style.cssText = `background:${col}22;color:${col};width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:800`;
  if (data.image) document.getElementById('modal-avatar').innerHTML = `<img src="${data.image}" style="width:44px;height:44px;border-radius:12px" />`;
  else document.getElementById('modal-avatar').textContent = sym.slice(0,3);
  document.getElementById('modal-name').textContent = data.name || sym;
  document.getElementById('modal-sym').textContent = sym;
  document.getElementById('modal-type').textContent = type.toUpperCase();
  const up = parseFloat(data.change) >= 0;
  document.getElementById('m-price').textContent = fmtPrice(data.price, type);
  const chgEl = document.getElementById('m-change');
  chgEl.textContent = (up?'+':'') + parseFloat(data.change).toFixed(3) + (type==='forex' ? '' : '%');
  chgEl.style.color = up ? 'var(--green)' : 'var(--red)';
  document.getElementById('m-high').textContent = fmtPrice(data.high, type);
  document.getElementById('m-low').textContent = fmtPrice(data.low, type);
  document.getElementById('m-vol').textContent = fmtVol(data.volume);
  document.getElementById('m-cap').textContent = data.market_cap ? fmt(data.market_cap) : '--';
  loadChart();
  buildDiffRow();
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  if (refreshInterval) { clearInterval(refreshInterval); refreshInterval = null; }
}

function setPeriod(p) {
  currentPeriod = p;
  document.querySelectorAll('.pbtn').forEach(b => b.classList.toggle('active', b.textContent === p));
  loadChart();
}

function setChartType(t) {
  currentChartType = t;
  document.querySelectorAll('.cbtn').forEach(b => b.classList.toggle('active', b.textContent === t.charAt(0).toUpperCase()+t.slice(1)));
  loadChart();
}

async function loadChart() {
  if (!currentSymbol) return;
  const sym = currentSymbol.replace('/','');
  try {
    if (currentChartType === 'candle') {
      const res = await fetch(`/api/candles/${sym}?period=${currentPeriod}`);
      const data = await res.json();
      renderCandleChart(data);
    } else {
      const res = await fetch(`/api/history/${sym}?period=${currentPeriod}`);
      const data = await res.json();
      renderLineChart(data);
    }
  } catch(e) { console.error(e); }
}

function renderLineChart(data) {
  const labels = data.map(d => d.t);
  const values = data.map(d => d.v);
  const up = values[values.length-1] >= values[0];
  const col = up ? '#3fb950' : '#f85149';
  if (detailChart) detailChart.destroy();
  const ctx = document.getElementById('detail-chart').getContext('2d');
  const grad = ctx.createLinearGradient(0,0,0,260);
  grad.addColorStop(0, col + '30');
  grad.addColorStop(1, col + '00');
  detailChart = new Chart(ctx, {
    type: currentChartType === 'bar' ? 'bar' : 'line',
    data: {
      labels,
      datasets: [{
        data: values,
        borderColor: col,
        backgroundColor: currentChartType === 'area' ? grad : currentChartType === 'bar' ? col + '88' : 'transparent',
        borderWidth: 1.5,
        fill: currentChartType === 'area',
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderRadius: currentChartType === 'bar' ? 3 : 0
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1c2333', borderColor: '#30363d', borderWidth: 1,
          titleColor: '#7d8590', bodyColor: '#e6edf3',
          callbacks: { label: ctx => ' $' + parseFloat(ctx.parsed.y).toFixed(4) }
        }
      },
      scales: {
        x: {
          ticks: { color:'#484f58', font:{family:'DM Mono',size:10}, maxTicksLimit:8, maxRotation:0 },
          grid: { color:'rgba(255,255,255,0.04)', drawBorder: false }
        },
        y: {
          position:'right',
          ticks: { color:'#484f58', font:{family:'DM Mono',size:10},
            callback: v => v >= 1000 ? '$'+v.toFixed(0) : '$'+parseFloat(v).toFixed(4)
          },
          grid: { color:'rgba(255,255,255,0.04)', drawBorder: false }
        }
      }
    }
  });
}

function renderCandleChart(data) {
  if (detailChart) detailChart.destroy();
  const ctx = document.getElementById('detail-chart').getContext('2d');
  const labels = data.map(d => d.t);
  detailChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Low-High',
          data: data.map(d => [d.l, d.h]),
          backgroundColor: data.map(d => d.c >= d.o ? '#3fb95044' : '#f8514944'),
          borderColor: data.map(d => d.c >= d.o ? '#3fb950' : '#f85149'),
          borderWidth: 1, borderRadius: 0,
        },
        {
          label: 'Open-Close',
          data: data.map(d => [d.o, d.c]),
          backgroundColor: data.map(d => d.c >= d.o ? '#3fb950cc' : '#f85149cc'),
          borderColor: data.map(d => d.c >= d.o ? '#3fb950' : '#f85149'),
          borderWidth: 1, borderRadius: 2,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor:'#1c2333', borderColor:'#30363d', borderWidth:1,
          callbacks: {
            label: (ctx) => {
              const d = data[ctx.dataIndex];
              return [`O: ${d.o}`, `H: ${d.h}`, `L: ${d.l}`, `C: ${d.c}`];
            }
          }
        }
      },
      scales: {
        x: { ticks:{ color:'#484f58', font:{family:'DM Mono',size:10}, maxTicksLimit:8, maxRotation:0 }, grid:{ color:'rgba(255,255,255,0.04)' } },
        y: { position:'right', ticks:{ color:'#484f58', font:{family:'DM Mono',size:10}, callback: v => v>=1000?'$'+v.toFixed(0):'$'+v.toFixed(2) }, grid:{ color:'rgba(255,255,255,0.04)' } }
      }
    }
  });
}

async function buildDiffRow() {
  const sym = (currentSymbol||'').replace('/','');
  const periods = [
    { label:'30 Min', p:'30M' },
    { label:'5 Hours', p:'5H' },
    { label:'10 Hours', p:'10H' },
    { label:'1 Day', p:'1D' },
    { label:'1 Week', p:'1W' },
    { label:'1 Month', p:'1M' },
    { label:'3 Months', p:'3M' },
    { label:'1 Year', p:'1Y' },
    { label:'5 Years', p:'5Y' }
  ];
  const row = document.getElementById('modal-diff-row');
  row.innerHTML = periods.map(p => `<div class="diff-card"><div class="diff-label">${p.label}</div><div class="diff-val" id="diff-${p.p}">...</div></div>`).join('');
  for (const {p} of periods) {
    try {
      const res = await fetch(`/api/history/${sym}?period=${p}`);
      const data = await res.json();
      if (data && data.length > 1) {
        const first = data[0].v, last = data[data.length-1].v;
        const pct = ((last - first) / first * 100).toFixed(2);
        const el = document.getElementById(`diff-${p}`);
        if (el) {
          el.textContent = (pct >= 0 ? '+' : '') + pct + '%';
          el.className = 'diff-val ' + (pct >= 0 ? 'up' : 'down');
        }
      }
    } catch(e) {}
  }
}

// SEARCH
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchTimer = null;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const q = searchInput.value.trim();
  if (!q) { searchResults.classList.remove('show'); return; }
  searchTimer = setTimeout(async () => {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!data.length) { searchResults.innerHTML = '<div class="sr-item" style="color:var(--text3)">No results</div>'; }
    else {
      searchResults.innerHTML = data.map(d =>
        `<div class="sr-item" onclick="openDetail('${d.symbol}','${d.type}',${JSON.stringify(d).replace(/"/g,'&quot;')})">
          <div><div class="sr-sym">${d.symbol}</div><div class="sr-name">${d.name}</div></div>
          <div class="sr-price">${fmtPrice(d.price, d.type)}</div>
        </div>`
      ).join('');
    }
    searchResults.classList.add('show');
  }, 300);
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) searchResults.classList.remove('show');
});

// DATA FETCH
async function fetchAll() {
  try {
    const [sRes, cRes, fRes] = await Promise.all([
      fetch('/api/stocks'), fetch('/api/crypto'), fetch('/api/forex')
    ]);
    stocksData = await sRes.json();
    cryptoData = await cRes.json();
    forexData = await fRes.json();

    // update index stats
    const btc = cryptoData.find(c => c.symbol === 'BTC');
    if (btc) {
      document.getElementById('btc-stat').textContent = '$' + btc.price.toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:0});
      const be = document.getElementById('btc-chg');
      be.textContent = (btc.change>=0?'+':'') + btc.change.toFixed(2) + '%';
      be.className = 'stat-chg ' + (btc.change>=0?'up':'down');
    }
    const eur = forexData.find(f => f.pair === 'EUR/USD');
    if (eur) {
      document.getElementById('eur-stat').textContent = eur.price.toFixed(4);
      const ee = document.getElementById('eur-chg');
      ee.textContent = (eur.change>=0?'+':'') + eur.change.toFixed(3);
      ee.className = 'stat-chg ' + (eur.change>=0?'up':'down');
    }

    buildTicker(stocksData, cryptoData, forexData);
    renderAll();

    // shimmer stock prices
    document.querySelectorAll('.card-price,.row-price').forEach(el => {
      el.style.transition = 'color 0.4s';
      el.style.color = 'var(--accent)';
      setTimeout(() => el.style.color = '', 400);
    });
  } catch(e) { console.error('Fetch error:', e); }
}

// LIVE PRICE FLUCTUATION (shimmer on cards every 3s)
function liveFlicker() {
  if (document.getElementById('modal-overlay').classList.contains('open')) return;
  const cards = document.querySelectorAll('.card-price');
  cards.forEach(el => {
    const cur = parseFloat(el.textContent.replace(/[$,]/g,''));
    if (!cur) return;
    const delta = cur * (Math.random() * 0.004 - 0.002);
    const newVal = cur + delta;
    const up = delta >= 0;
    el.textContent = newVal >= 1000 ? '$' + newVal.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}) : '$' + newVal.toFixed(4);
    el.style.color = up ? 'var(--green)' : 'var(--red)';
    setTimeout(() => el.style.color = '', 600);
  });
}

// INIT
fetchAll();
setInterval(fetchAll, 15000);
setInterval(liveFlicker, 3000);
