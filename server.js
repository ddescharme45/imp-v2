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

const htmlUI = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Imp v2</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
  body { background: #0c0c0e; color: #fff; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
  .topbar {
    height: 46px; background: #141417; border-bottom: 1px solid #242429;
    display: flex; align-items: center; padding: 0 12px; gap: 10px; z-index: 10;
  }
  .nav-btns { display: flex; gap: 6px; }
  .icon-btn {
    background: transparent; border: none; color: #a1a1aa; width: 28px; height: 28px;
    border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px;
  }
  .icon-btn:hover { background: #27272a; color: #fff; }
  .url-bar {
    flex: 1; background: #1e1e22; border: 1px solid #2e2e34; border-radius: 999px;
    height: 30px; display: flex; align-items: center; padding: 0 14px;
  }
  .url-bar input { width: 100%; background: transparent; border: none; color: #e4e4e7; font-size: 13px; outline: none; }
  .workspace { flex: 1; display: flex; overflow: hidden; }
  .sidebar {
    width: 48px; background: #111114; border-right: 1px solid #222226;
    display: flex; flex-direction: column; align-items: center; padding: 10px 0; gap: 8px;
  }
  .tab-btn {
    width: 34px; height: 34px; border-radius: 8px; background: #1c1c21; border: 1px solid transparent;
    color: #a1a1aa; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600;
  }
  .tab-btn.active { background: #27272e; border-color: #3f3f46; color: #fff; }
  .add-tab { background: transparent; font-size: 18px; }
  .viewport {
    flex: 1; position: relative; overflow: hidden;
    background: radial-gradient(circle at 20% 30%, #26262b 0%, #0f0f12 45%, #1a1a1f 80%, #0a0a0c 100%);
  }
  .tab-view { width: 100%; height: 100%; display: none; flex-direction: column; }
  .tab-view.active { display: flex; }
  .home-screen { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; text-align: center; }
  .logo { font-size: 54px; font-weight: 600; letter-spacing: -1px; margin-bottom: 24px; color: #f4f4f5; }
  .search-box {
    width: 100%; max-width: 520px; background: rgba(34, 34, 38, 0.85);
    border: 1px solid #323238; border-radius: 10px; padding: 13px 18px; margin-bottom: 34px;
  }
  .search-box input { width: 100%; background: transparent; border: none; color: #fff; font-size: 15px; outline: none; }
  .shortcuts { display: flex; gap: 28px; flex-wrap: wrap; justify-content: center; }
  .shortcut { display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; color: #d4d4d8; width: 64px; }
  .shortcut:hover { transform: translateY(-3px); color: #fff; }
  .shortcut-icon {
    width: 46px; height: 46px; border-radius: 12px; background: rgba(255,255,255,0.05);
    border: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: center; font-size: 20px;
  }
  .shortcut span { font-size: 11px; color: #a1a1aa; }
  iframe { width: 100%; height: 100%; border: none; background: #fff; }
  .app-panel { flex: 1; padding: 32px; overflow-y: auto; background: #121215; display: flex; flex-direction: column; align-items: center; }
  .card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; width: 100%; max-width: 820px; margin-top: 20px; }
  .card { background: #1c1c21; border: 1px solid #2c2c34; border-radius: 14px; padding: 22px 14px; cursor: pointer; text-align: center; transition: 0.15s; }
  .card:hover { border-color: #71717a; background: #27272e; transform: translateY(-2px); }
</style>
</head>
<body>
  <div class="topbar">
    <div class="nav-btns">
      <button class="icon-btn" onclick="goHome()" title="Home">⌂</button>
      <button class="icon-btn" onclick="reloadTab()" title="Reload">↻</button>
    </div>
    <div class="url-bar">
      <input id="topUrlInput" type="text" placeholder="Search or enter address..." onkeydown="if(event.key==='Enter') navigate(activeTabId, this.value)">
    </div>
    <button class="icon-btn" onclick="document.documentElement.requestFullscreen()" title="Fullscreen">⛶</button>
  </div>
  <div class="workspace">
    <div class="sidebar" id="sidebar">
      <button class="tab-btn add-tab" onclick="createTab()" title="New Tab">+</button>
    </div>
    <div class="viewport" id="viewport"></div>
  </div>
<script>
  let tabs = [], activeTabId = null, tabCounter = 0;

  function createTab() {
    tabCounter++;
    const id = 'tab-' + tabCounter;
    tabs.push({ id, url: '' });
    renderTabs();
    switchTab(id);
  }

  function closeTab(e, id) {
    e.stopPropagation();
    if (tabs.length === 1) return;
    tabs = tabs.filter(t => t.id !== id);
    document.getElementById(id)?.remove();
    if (activeTabId === id) switchTab(tabs[tabs.length - 1].id);
    renderTabs();
  }

  function switchTab(id) {
    activeTabId = id;
    document.querySelectorAll('.tab-btn[data-id]').forEach(b => b.classList.toggle('active', b.dataset.id === id));
    document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === id));
    document.getElementById('topUrlInput').value = tabs.find(t => t.id === id)?.url || '';
  }

  function renderTabs() {
    const sidebar = document.getElementById('sidebar');
    const addBtn = sidebar.querySelector('.add-tab');
    sidebar.querySelectorAll('.tab-btn[data-id]').forEach(el => el.remove());
    tabs.forEach((tab, idx) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (tab.id === activeTabId ? ' active' : '');
      btn.dataset.id = tab.id;
      btn.textContent = idx + 1;
      btn.onclick = () => switchTab(tab.id);
      btn.oncontextmenu = (e) => closeTab(e, tab.id);
      sidebar.insertBefore(btn, addBtn);
      if (!document.getElementById(tab.id)) {
        const view = document.createElement('div');
        view.className = 'tab-view';
        view.id = tab.id;
        view.innerHTML = getHomeHTML(tab.id);
        document.getElementById('viewport').appendChild(view);
      }
    });
  }

  function getHomeHTML(tabId) {
    return '<div class="home-screen">' +
      '<div class="logo">Imp v2</div>' +
      '<div class="search-box"><input type="text" placeholder="Search or enter address..." onkeydown="if(event.key===\\'Enter\\') navigate(\\'' + tabId + '\\', this.value)"></div>' +
      '<div class="shortcuts">' +
        '<div class="shortcut" onclick="openApp(\\'' + tabId + '\\', \\'games\\')"><div class="shortcut-icon">🎮</div><span>Games</span></div>' +
        '<div class="shortcut" onclick="openApp(\\'' + tabId + '\\', \\'apps\\')"><div class="shortcut-icon">⊞</div><span>Apps</span></div>' +
        '<div class="shortcut" onclick="openApp(\\'' + tabId + '\\', \\'music\\')"><div class="shortcut-icon">♫</div><span>Music</span></div>' +
        '<div class="shortcut" onclick="openApp(\\'' + tabId + '\\', \\'ai\\')"><div class="shortcut-icon">🤖</div><span>AI</span></div>' +
        '<div class="shortcut" onclick="openApp(\\'' + tabId + '\\', \\'settings\\')"><div class="shortcut-icon">⚙</div><span>Settings</span></div>' +
      '</div></div>';
  }

  function goHome() {
    if (!activeTabId) return;
    tabs.find(t => t.id === activeTabId).url = '';
    document.getElementById('topUrlInput').value = '';
    document.getElementById(activeTabId).innerHTML = getHomeHTML(activeTabId);
  }

  function reloadTab() {
    const iframe = document.querySelector('#' + activeTabId + ' iframe');
    if (iframe) iframe.src = iframe.src;
  }

  function navigate(tabId, input) {
    const q = input.trim();
    if (!q) return;
    let url = q.startsWith('http') ? q : (q.includes('.') && !q.includes(' ') ? 'https://' + q : 'https://duckduckgo.com' + encodeURIComponent(q));
    tabs.find(t => t.id === tabId).url = url;
    if (tabId === activeTabId) document.getElementById('topUrlInput').value = url;
    document.getElementById(tabId).innerHTML = '<iframe src="/proxy?url=' + encodeURIComponent(url) + '"></iframe>';
  }

  function openApp(tabId, app) {
    const view = document.getElementById(tabId);
    tabs.find(t => t.id === tabId).url = 'imp://' + app;
    if (tabId === activeTabId) document.getElementById('topUrlInput').value = 'imp://' + app;
    const menus = {
      games: '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://play2048.co\\')"><h3>2048</h3></div>' +
             '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://hextris.io\\')"><h3>Hextris</h3></div>' +
             '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://slowroads.io\\')"><h3>Slow Roads</h3></div>' +
             '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://poki.com\\')"><h3>Poki</h3></div>',
      apps: '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://youtube.com\\')"><h3>YouTube</h3></div>' +
            '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://tiktok.com\\')"><h3>TikTok</h3></div>' +
            '<div class="card" onclick="navigate(\\''+tabId+'\\', \\'https://discord.com\\')"><h3>Discord</h3></div>' +
            '<div class="card" onclick="navigate(\''+tabId+'\', \'https://reddit.com\')"><h3>Reddit</h3></div>' +
            '<div class="card" onclick="navigate(\''+tabId+'\', \'https://coolmathgames.com\')"><h3>Coolmath</h3></div>' +
            '<div class="card" onclick="navigate(\''+tabId+'\', \'https://crazygames.com\')"><h3>CrazyGames</h3></div>',
      music: '<div class="card" onclick="navigate(\''+tabId+'\', \'https://soundcloud.com\')"><h3>SoundCloud</h3></div>' +
             '<div class="card" onclick="navigate(\''+tabId+'\', \'https://audiomack.com\')"><h3>Audiomack</h3></div>',
      ai: '<div class="card" onclick="navigate(\''+tabId+'\', \'https://duck.ai\')"><h3>Duck.ai</h3></div>',
      settings: '<div class="card" onclick="document.title=\'Google Docs\'"><h3>Cloak Tab as Google Docs</h3></div>'
    };
    view.innerHTML = '<div class="app-panel"><h2>' + app.toUpperCase() + '</h2><div class="card-grid">' + menus[app] + '</div></div>';
  }

  createTab();
</script>
</body>
</html>`;

app.get('/', (req, res) => res.send(htmlUI));
app.listen(PORT, () => console.log('Imp v2 running on port ' + PORT));
