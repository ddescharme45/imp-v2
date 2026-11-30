const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();
const PORT = process.env.PORT || 3000;

app.use('/proxy', (req, res, next) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('Missing URL');
  createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: { '^/proxy': '' },
    onProxyRes: (proxyRes) => {
      delete proxyRes.headers['x-frame-options'];
      delete proxyRes.headers['content-security-policy'];
    }
  })(req, res, next);
});

const clientScript = `
  document.title = 'Imp v2';
  const style = document.createElement('style');
  style.textContent = \`
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, sans-serif; }
    body { background: #0c0c0e; color: #fff; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    .topbar { height: 46px; background: #141417; border-bottom: 1px solid #242429; display: flex; align-items: center; padding: 0 12px; gap: 10px; }
    .icon-btn { background: transparent; border: none; color: #a1a1aa; width: 28px; height: 28px; border-radius: 6px; cursor: pointer; font-size: 15px; }
    .icon-btn:hover { background: #27272a; color: #fff; }
    .url-bar { flex: 1; background: #1e1e22; border: 1px solid #2e2e34; border-radius: 999px; height: 30px; display: flex; align-items: center; padding: 0 14px; }
    .url-bar input { width: 100%; background: transparent; border: none; color: #e4e4e7; font-size: 13px; outline: none; }
    .workspace { flex: 1; display: flex; overflow: hidden; }
    .sidebar { width: 48px; background: #111114; border-right: 1px solid #222226; display: flex; flex-direction: column; align-items: center; padding: 10px 0; gap: 8px; }
    .tab-btn { width: 34px; height: 34px; border-radius: 8px; background: #1c1c21; border: 1px solid transparent; color: #a1a1aa; cursor: pointer; font-weight: 600; }
    .tab-btn.active { background: #27272e; border-color: #3f3f46; color: #fff; }
    .viewport { flex: 1; position: relative; background: radial-gradient(circle at 20% 30%, #26262b 0%, #0f0f12 50%, #0a0a0c 100%); }
    .tab-view { width: 100%; height: 100%; display: none; flex-direction: column; }
    .tab-view.active { display: flex; }
    .home { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; }
    .logo { font-size: 54px; font-weight: 600; margin-bottom: 24px; }
    .search-box { width: 100%; max-width: 520px; background: #222226; border: 1px solid #323238; border-radius: 10px; padding: 13px 18px; margin-bottom: 34px; }
    .search-box input { width: 100%; background: transparent; border: none; color: #fff; font-size: 15px; outline: none; }
    .shortcuts { display: flex; gap: 26px; flex-wrap: wrap; justify-content: center; }
    .shortcut { display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; width: 64px; }
    .shortcut:hover { transform: translateY(-3px); }
    .s-icon { width: 46px; height: 46px; border-radius: 12px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; }
    .shortcut span { font-size: 11px; color: #a1a1aa; }
    iframe { width: 100%; height: 100%; border: none; background: #fff; }
    .panel { flex: 1; padding: 32px; overflow-y: auto; background: #121215; display: flex; flex-direction: column; align-items: center; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; width: 100%; max-width: 820px; margin-top: 20px; }
    .card { background: #1c1c21; border: 1px solid #2c2c34; border-radius: 14px; padding: 22px 14px; cursor: pointer; text-align: center; font-weight: 600; }
    .card:hover { border-color: #71717a; background: #27272e; }
  \`;
  document.head.appendChild(style);

  const el = (tag, cls, text) => {
    const d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text) d.textContent = text;
    return d;
  };

  const topbar = el('div', 'topbar');
  const homeBtn = el('button', 'icon-btn', '⌂');
  const relBtn = el('button', 'icon-btn', '↻');
  const urlWrap = el('div', 'url-bar');
  const topInput = el('input');
  topInput.placeholder = 'Search or enter address...';
  urlWrap.appendChild(topInput);
  const fullBtn = el('button', 'icon-btn', '⛶');
  fullBtn.onclick = () => document.documentElement.requestFullscreen();
  topbar.append(homeBtn, relBtn, urlWrap, fullBtn);

  const workspace = el('div', 'workspace');
  const sidebar = el('div', 'sidebar');
  const addBtn = el('button', 'tab-btn', '+');
  sidebar.appendChild(addBtn);
  const viewport = el('div', 'viewport');
  workspace.append(sidebar, viewport);
  document.body.append(topbar, workspace);

  let tabs = [], activeId = null, count = 0;
  const menuData = {
    games: [
      { name: '2048', url: 'https://play2048.co' },
      { name: 'Hextris', url: 'https://hextris.io' },
      { name: 'Slow Roads', url: 'https://slowroads.io' },
      { name: 'Poki', url: 'https://poki.com' }
    ],
    apps: [
      { name: 'YouTube', url: 'https://youtube.com' },
      { name: 'TikTok', url: 'https://tiktok.com' },
      { name: 'Discord', url: 'https://discord.com' },
      { name: 'Reddit', url: 'https://reddit.com' },
      { name: 'Coolmath', url: 'https://coolmathgames.com' },
      { name: 'CrazyGames', url: 'https://crazygames.com' }
    ],
    music: [
      { name: 'SoundCloud', url: 'https://soundcloud.com' },
      { name: 'Audiomack', url: 'https://audiomack.com' }
    ],
    ai: [
      { name: 'Duck.ai', url: 'https://duck.ai' }
    ],
    settings: [
      { name: 'Cloak as Google Docs', url: 'cloak' }
    ]
  };

  function addTab() {
    count++;
    const id = 't' + count;
    tabs.push({ id, url: '' });
    const btn = el('button', 'tab-btn', String(count));
    btn.id = 'b-' + id;
    btn.onclick = () => switchTab(id);
    sidebar.insertBefore(btn, addBtn);
    const view = el('div', 'tab-view');
    view.id = id;
    viewport.appendChild(view);
    switchTab(id);
    renderHome(id);
  }

  function switchTab(id) {
    activeId = id;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('b-' + id)?.classList.add('active');
    document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === id));
    topInput.value = tabs.find(t => t.id === id)?.url || '';
  }

  function renderHome(id) {
    const t = tabs.find(x => x.id === id);
    t.url = '';
    if (id === activeId) topInput.value = '';
    const v = document.getElementById(id);
    v.innerHTML = '';
    const home = el('div', 'home');
    home.appendChild(el('div', 'logo', 'Imp v2'));
    const sBox = el('div', 'search-box');
    const sInp = el('input');
    sInp.placeholder = 'Search or enter address...';
    sInp.onkeydown = (e) => { if (e.key === 'Enter') navigate(id, sInp.value); };
    sBox.appendChild(sInp);
    home.appendChild(sBox);

    const scRow = el('div', 'shortcuts');
    const items = [
      { key: 'games', icon: '🎮', label: 'Games' },
      { key: 'apps', icon: '⊞', label: 'Apps' },
      { key: 'music', icon: '♫', label: 'Music' },
      { key: 'ai', icon: '🤖', label: 'AI' },
      { key: 'settings', icon: '⚙', label: 'Settings' }
    ];
    items.forEach(item => {
      const sc = el('div', 'shortcut');
      sc.append(el('div', 's-icon', item.icon), el('span', '', item.label));
      sc.onclick = () => openMenu(id, item.key);
      scRow.appendChild(sc);
    });
    home.appendChild(scRow);
    v.appendChild(home);
  }

  function openMenu(id, key) {
    tabs.find(x => x.id === id).url = 'imp://' + key;
    if (id === activeId) topInput.value = 'imp://' + key;
    const v = document.getElementById(id);
    v.innerHTML = '';
    const panel = el('div', 'panel');
    panel.appendChild(el('h2', '', key.toUpperCase()));
    const grid = el('div', 'grid');
    menuData[key].forEach(entry => {
      const card = el('div', 'card', entry.name);
      card.onclick = () => entry.url === 'cloak' ? (document.title = 'Google Docs') : navigate(id, entry.url);
      grid.appendChild(card);
    });
    panel.appendChild(grid);
    v.appendChild(panel);
  }

  function navigate(id, q) {
    q = q.trim();
    if (!q) return;
    const url = q.startsWith('http') ? q : (q.includes('.') && !q.includes(' ') ? 'https://' + q : 'https://duckduckgo.com' + encodeURIComponent(q));
    tabs.find(x => x.id === id).url = url;
    if (id === activeId) topInput.value = url;
    const v = document.getElementById(id);
    v.innerHTML = '';
    const frame = el('iframe');
    frame.src = '/proxy?url=' + encodeURIComponent(url);
    v.appendChild(frame);
  }

  addBtn.onclick = addTab;
  homeBtn.onclick = () => renderHome(activeId);
  relBtn.onclick = () => { const f = document.querySelector('#' + activeId + ' iframe'); if (f) f.src = f.src; };
  topInput.onkeydown = (e) => { if (e.key === 'Enter') navigate(activeId, topInput.value); };

  addTab();
`;

app.get('/', (req, res) => {
  res.type('html').send('<body><script>' + clientScript + '</script></body>');
});

app.listen(PORT, () => console.log('Imp v2 running on port ' + PORT));
