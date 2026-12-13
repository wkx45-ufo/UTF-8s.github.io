/* ===== Windows 12 Simulator - Logic ===== */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const state = {
    windows: new Map(),      // id -> win data
    z: 100,
    theme: localStorage.getItem('w12-theme') || 'dark',
    wallpaper: localStorage.getItem('w12-wallpaper') || 'default',
  };

  /* ---------- Clock ---------- */
  const pad = n => String(n).padStart(2, '0');
  const weekday = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  function updateClock() {
    const now = new Date();
    const h = pad(now.getHours()), m = pad(now.getMinutes());
    const lc = $('#lockClock'), ld = $('#lockDate');
    if (lc) lc.textContent = `${h}:${m}`;
    if (ld) ld.textContent = `${weekday[now.getDay()]}, ${now.getMonth()+1}月${now.getDate()}日`;
    const tc = $('#taskClock'), td = $('#taskDate');
    if (tc) tc.textContent = `${h}:${m}`;
    if (td) td.textContent = `${now.getMonth()+1}/${now.getDate()}/${now.getFullYear()}`;
  }
  setInterval(updateClock, 1000); updateClock();

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('w12-theme', t);
  }
  applyTheme(state.theme);

  /* ---------- Wallpaper variants (body backgrounds via data-wp) ---------- */
  const wallpapers = {
    default: null,
    sunset: 'linear-gradient(135deg,#2b1055,#7597de 60%,#ff9a9e)',
    ocean:  'linear-gradient(135deg,#0f2027,#203a43,#2c5364)',
    forest: 'linear-gradient(135deg,#134e5e,#71b280)',
    candy:  'linear-gradient(135deg,#ff6a88,#ff99ac 50%,#ffc3a0)',
    mono:   'linear-gradient(135deg,#232526,#414345)',
  };
  function applyWallpaper(key) {
    state.wallpaper = key;
    localStorage.setItem('w12-wallpaper', key);
    const w = wallpapers[key];
    if (w) {
      document.body.style.background = w;
      document.body.style.backgroundAttachment = 'fixed';
    } else {
      document.body.style.background = '';
    }
  }
  applyWallpaper(state.wallpaper);

  /* ---------- Apps registry ---------- */
  // Each app: { id, name, icon, render(el, win) }
  const apps = {};

  function registerApp(def) { apps[def.id] = def; }

  /* ---- Explorer ---- */
  registerApp({
    id: 'explorer', name: '文件资源管理器', icon: '📁',
    render(el) {
      const locations = [
        { id: 'home', name: '主文件夹', icon: '🏠' },
        { id: 'desktop', name: '桌面', icon: '🖥️' },
        { id: 'docs', name: '文档', icon: '📄' },
        { id: 'pics', name: '图片', icon: '🖼️' },
        { id: 'music', name: '音乐', icon: '🎵' },
        { id: 'videos', name: '视频', icon: '🎬' },
        { id: 'downloads', name: '下载', icon: '⬇️' },
        { id: 'pc', name: '此电脑', icon: '💻' },
      ];
      const tree = {
        home: [
          { n: '文档', i: '📁' }, { n: '图片', i: '🖼️' }, { n: '下载', i: '⬇️' },
          { n: '项目', i: '📁' }, { n: 'readme.txt', i: '📄' },
        ],
        desktop: [
          { n: '此电脑', i: '💻' }, { n: '回收站', i: '🗑️' }, { n: '便签.txt', i: '📄' },
        ],
        docs: [
          { n: '工作报告.docx', i: '📝' }, { n: '预算.xlsx', i: '📊' },
          { n: '笔记.txt', i: '📄' }, { n: '存档', i: '📁' },
        ],
        pics: [
          { n: '假期照片', i: '📁' }, { n: '截图.png', i: '🖼️' },
          { n: '壁纸.jpg', i: '🖼️' }, { n: '头像.png', i: '🖼️' },
        ],
        music: [
          { n: 'Favorites', i: '🎵' }, { n: 'song1.mp3', i: '🎧' }, { n: 'song2.mp3', i: '🎧' },
        ],
        videos: [
          { n: '电影', i: '📁' }, { n: 'clip.mp4', i: '🎬' },
        ],
        downloads: [
          { n: 'installer.exe', i: '⚙️' }, { n: 'archive.zip', i: '🗜️' }, { n: 'photo.jpg', i: '🖼️' },
        ],
        pc: [
          { n: '本地磁盘 (C:)', i: '💽' }, { n: '数据 (D:)', i: '💽' }, { n: 'DVD 驱动器 (E:)', i: '💿' },
        ],
      };
      let cur = 'home';
      el.innerHTML = `
        <div class="explorer">
          <div class="ex-sidebar">
            ${locations.map(l => `<div class="nav-item ${l.id===cur?'active':''}" data-id="${l.id}"><span>${l.icon}</span><span>${l.name}</span></div>`).join('')}
          </div>
          <div class="ex-main">
            <div class="ex-toolbar">
              <button class="nav-btn" id="exBack">◀</button>
              <button class="nav-btn" id="exFwd">▶</button>
              <div class="path" id="exPath">此电脑 › 主文件夹</div>
            </div>
            <div class="ex-content" id="exContent"></div>
          </div>
        </div>`;
      const content = $('#exContent', el), pathEl = $('#exPath', el);
      const render = () => {
        const loc = locations.find(l => l.id === cur);
        pathEl.textContent = `此电脑 › ${loc.name}`;
        $$('.nav-item', el).forEach(n => n.classList.toggle('active', n.dataset.id === cur));
        content.innerHTML = (tree[cur] || []).map(f =>
          `<div class="file-tile"><div class="fico">${f.i}</div><div class="fname">${f.n}</div></div>`
        ).join('') || '<div style="color:var(--text-dim);padding:20px;font-size:13px;">此文件夹为空</div>';
      };
      render();
      $$('.nav-item', el).forEach(n => n.onclick = () => { cur = n.dataset.id; render(); });
      $('#exBack', el).onclick = () => {};
      $('#exFwd', el).onclick = () => {};
    }
  });

  /* ---- Edge browser ---- */
  registerApp({
    id: 'edge', name: 'Microsoft Edge', icon: '🌐',
    render(el) {
      el.innerHTML = `
        <div class="edge">
          <div class="edge-bar">
            <button class="nav-btn">◀</button>
            <button class="nav-btn">▶</button>
            <button class="nav-btn">⟳</button>
            <div class="addr"><span>🔒</span><input id="edgeAddr" value="https://www.bing.com" /></div>
          </div>
          <div class="edge-page" id="edgePage"></div>
        </div>`;
      const page = $('#edgePage', el);
      const sites = [
        { n: 'Bing', i: '🔍' }, { n: 'YouTube', i: '📺' }, { n: 'GitHub', i: '🐙' },
        { n: '微博', i: '📡' }, { n: '知乎', i: '💡' }, { n: '淘宝', i: '🛒' },
        { n: '哔哩哔哩', i: '📹' }, { n: '邮箱', i: '✉️' },
      ];
      const home = () => {
        page.innerHTML = `
          <div class="edge-hero">
            <h1>Microsoft Edge</h1>
            <p>由 AI 驱动的浏览器 — Windows 12 专属体验</p>
            <div class="edge-sites">
              ${sites.map(s => `<div class="site-tile" data-s="${s.n}"><span class="sico">${s.i}</span>${s.n}</div>`).join('')}
            </div>
          </div>`;
        $$('.site-tile', page).forEach(t => t.onclick = () => {
          const n = t.dataset.s;
          $('#edgeAddr', el).value = `https://www.${n.toLowerCase()}.com`;
          page.innerHTML = `<div class="edge-hero"><h1>${n}</h1><p style="margin-top:20px">正在加载 ${n} 的模拟页面…</p><p style="color:var(--text-dim);margin-top:30px">（这是一个演示环境，不会访问真实网络）</p></div>`;
        });
      };
      home();
      $('#edgeAddr', el).addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const v = e.target.value;
          page.innerHTML = `<div class="edge-hero"><h1 style="font-size:26px">${v}</h1><p style="color:var(--text-dim);margin-top:20px">演示环境：无法访问真实网络。<br>请试试主页上的快捷方式。</p><button class="site-tile" style="margin:30px auto 0;display:block" id="goHome">返回主页</button></div>`;
          $('#goHome', page).onclick = home;
        }
      });
    }
  });

  /* ---- Notepad ---- */
  registerApp({
    id: 'notepad', name: '记事本', icon: '📝',
    render(el) {
      const key = 'w12-notepad';
      el.innerHTML = `
        <div class="notepad">
          <div class="np-menu"><span>文件(F)</span><span>编辑(E)</span><span>查看(V)</span></div>
          <textarea id="npArea" placeholder="在此输入文本…"></textarea>
        </div>`;
      const ta = $('#npArea', el);
      ta.value = localStorage.getItem(key) || '';
      ta.addEventListener('input', () => localStorage.setItem(key, ta.value));
    }
  });

  /* ---- Calculator ---- */
  registerApp({
    id: 'calc', name: '计算器', icon: '🧮',
    render(el) {
      el.innerHTML = `
        <div class="calc">
          <div class="calc-display" id="calcDisp">0</div>
          <div class="calc-keys" id="calcKeys"></div>
        </div>`;
      const disp = $('#calcDisp', el);
      const keys = ['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','⌫','='];
      let expr = '';
      const show = () => disp.textContent = expr === '' ? '0' : expr;
      const evalExpr = () => {
        try {
          const s = expr.replace(/×/g,'*').replace(/÷/g,'/').replace(/%/g,'/100').replace(/−/g,'-');
          let r = Function('"use strict";return ('+s+')')();
          if (!isFinite(r)) r = '错误';
          expr = String(r);
        } catch { expr = '错误'; }
        show();
      };
      $('#calcKeys', el).innerHTML = keys.map(k => {
        const cls = ['÷','×','-','+','='].includes(k) ? 'op' : (k === '=' ? 'eq' : '');
        return `<button class="calc-key ${cls}" data-k="${k}">${k}</button>`;
      }).join('');
      $$('.calc-key', el).forEach(b => b.onclick = () => {
        const k = b.dataset.k;
        if (k === 'C') { expr = ''; }
        else if (k === '⌫') { expr = expr.slice(0,-1); }
        else if (k === '±') { if (expr) expr = expr.startsWith('-') ? expr.slice(1) : '-'+expr; }
        else if (k === '=') { evalExpr(); return; }
        else { if (expr === '错误') expr = ''; expr += k; }
        show();
      });
    }
  });

  /* ---- Settings ---- */
  registerApp({
    id: 'settings', name: '设置', icon: '⚙️',
    render(el) {
      const sections = [
        { id: 'system', name: '系统', icon: '💻' },
        { id: 'personal', name: '个性化', icon: '🎨' },
        { id: 'accounts', name: '账户', icon: '👤' },
        { id: 'network', name: '网络和 Internet', icon: '📶' },
        { id: 'apps', name: '应用', icon: '📦' },
        { id: 'about', name: '关于', icon: 'ℹ️' },
      ];
      let cur = 'personal';
      el.innerHTML = `
        <div class="settings">
          <div class="set-sidebar"><div class="set-nav" id="setNav"></div></div>
          <div class="set-main" id="setMain"></div>
        </div>`;
      const nav = $('#setNav', el), main = $('#setMain', el);
      const render = () => {
        nav.innerHTML = sections.map(s => `<button data-id="${s.id}" class="${s.id===cur?'active':''}"><span>${s.icon}</span> ${s.name}</button>`).join('');
        $$('button', nav).forEach(b => b.onclick = () => { cur = b.dataset.id; render(); });
        if (cur === 'personal') {
          const wpKeys = Object.keys(wallpapers);
          main.innerHTML = `
            <h2>个性化</h2>
            <div class="set-card">
              <div class="set-row"><div><span class="lbl">深色模式</span><small class="sub">切换深色 / 浅色主题</small></div><div class="toggle ${state.theme==='dark'?'on':''}" id="tTheme"></div></div>
            </div>
            <div class="set-card">
              <div class="set-row"><div><span class="lbl">壁纸</span><small class="sub">选择桌面背景</small></div></div>
              <div class="wallpapers">
                ${wpKeys.map(k => `<div class="wp ${state.wallpaper===k?'sel':''}" data-k="${k}" style="background:${wallpapers[k]||'linear-gradient(135deg,#0a0f24,#1a1140,#0a1a3a)'}"></div>`).join('')}
              </div>
            </div>`;
          $('#tTheme', main).onclick = e => { applyTheme(state.theme==='dark'?'light':'dark'); e.target.classList.toggle('on'); };
          $$('.wp', main).forEach(w => w.onclick = () => {
            applyWallpaper(w.dataset.k);
            $$('.wp', main).forEach(x => x.classList.toggle('sel', x.dataset.k === w.dataset.k));
          });
        } else if (cur === 'system') {
          main.innerHTML = `<h2>系统</h2><div class="set-card"><div class="set-row"><span class="lbl">显示器</span><small class="sub">1920 × 1080 · 100% 缩放</small></div><div class="set-row"><span class="lbl">声音</span><small class="sub">默认扬声器</small></div><div class="set-row"><span class="lbl">通知</span><small class="sub">已开启</small></div><div class="set-row"><span class="lbl">电源</span><small class="sub">平衡模式</small></div></div>`;
        } else if (cur === 'about') {
          main.innerHTML = `<h2>关于</h2><div class="set-card"><div class="set-row"><span class="lbl">Windows 规格</span></div><div class="set-row"><span class="lbl">版本</span><span style="font-size:12px">Windows 12 模拟器</span></div><div class="set-row"><span class="lbl">版本号</span><span style="font-size:12px">26100.1</span></div><div class="set-row"><span class="lbl">体验</span><span style="font-size:12px">Windows Feature Experience Pack</span></div><div class="set-row"><span class="lbl">设备</span><span style="font-size:12px">Trae 模拟设备</span></div></div>`;
        } else {
          const s = sections.find(x => x.id === cur);
          main.innerHTML = `<h2>${s.name}</h2><div class="set-card"><p style="color:var(--text-dim);font-size:13px;padding:10px">此为演示设置面板，部分选项不可用。</p></div>`;
        }
      };
      render();
    }
  });

  /* ---- Photos ---- */
  registerApp({
    id: 'photos', name: '照片', icon: '🖼️',
    render(el) {
      const grads = [
        'linear-gradient(135deg,#667eea,#764ba2)','linear-gradient(135deg,#f093fb,#f5576c)',
        'linear-gradient(135deg,#4facfe,#00f2fe)','linear-gradient(135deg,#43e97b,#38f9d7)',
        'linear-gradient(135deg,#fa709a,#fee140)','linear-gradient(135deg,#30cfd0,#330867)',
        'linear-gradient(135deg,#a8edea,#fed6e3)','linear-gradient(135deg,#ff9a9e,#fecfef)',
        'linear-gradient(135deg,#ffecd2,#fcb69f)','linear-gradient(135deg,#84fab0,#8fd3f4)',
        'linear-gradient(135deg,#5ee7df,#b490ca)','linear-gradient(135deg,#d299c2,#fef9d7)',
      ];
      el.innerHTML = `<div class="photos">${grads.map(g => `<div class="photo" style="background:${g}"></div>`).join('')}</div>`;
    }
  });

  /* ---- Store ---- */
  registerApp({
    id: 'store', name: 'Microsoft Store', icon: '🛍️',
    render(el) {
      const items = [
        { n: 'Spotify', i: '🎧', d: '音乐' }, { n: 'Discord', i: '💬', d: '通讯' },
        { n: 'Photoshop', i: '🎨', d: '创意' }, { n: 'VS Code', i: '💻', d: '开发' },
        { n: 'Netflix', i: '🎬', d: '娱乐' }, { n: '微信', i: '💚', d: '社交' },
        { n: 'Steam', i: '🎮', d: '游戏' }, { n: 'Zoom', i: '📹', d: '会议' },
      ];
      el.innerHTML = `<div class="store"><h2>Microsoft Store</h2><div class="store-grid">${items.map(it => `<div class="store-card"><div class="sico">${it.i}</div><h3>${it.n}</h3><small>${it.d}</small></div>`).join('')}</div></div>`;
    }
  });

  /* ---- Search (opens start with focus) ---- */
  registerApp({
    id: 'search', name: '搜索', icon: '🔍',
    render(el) { el.innerHTML = `<div style="padding:30px"><h2 style="font-weight:300">搜索</h2><p style="color:var(--text-dim);margin-top:10px">在开始菜单的搜索框中输入关键词，可快速查找应用和设置。</p></div>`; }
  });

  /* ---- Recycle bin ---- */
  registerApp({
    id: 'recycle', name: '回收站', icon: '🗑️',
    render(el) {
      el.innerHTML = `<div style="padding:30px;text-align:center"><div style="font-size:60px">🗑️</div><h2 style="font-weight:300;margin-top:10px">回收站</h2><p style="color:var(--text-dim);margin-top:8px">回收站为空</p></div>`;
    }
  });

  /* ---------- Window manager ---------- */
  const winArea = $('#windowArea');

  function openApp(id) {
    const app = apps[id]; if (!app) return;
    // If already open, focus / restore
    const existing = [...state.windows.values()].find(w => w.appId === id);
    if (existing) {
      if (existing.minimized) toggleMinimize(existing.id);
      else focusWindow(existing.id);
      return;
    }
    createWindow(app);
  }

  function createWindow(app) {
    const id = 'win-' + Math.random().toString(36).slice(2, 9);
    const vw = window.innerWidth, vh = window.innerHeight - 64;
    const w = Math.min(760, vw - 80);
    const h = Math.min(520, vh - 80);
    const offset = state.windows.size * 28;
    const x = Math.max(20, (vw - w) / 2 + offset - 100);
    const y = Math.max(20, (vh - h) / 2 + offset - 60);

    const el = document.createElement('div');
    el.className = 'window focused';
    el.id = id;
    el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${++state.z}`;
    el.innerHTML = `
      <div class="titlebar">
        <span class="ticon">${app.icon}</span>
        <span class="ttitle">${app.name}</span>
        <div class="win-controls">
          <button class="win-ctrl min" title="最小化">—</button>
          <button class="win-ctrl max" title="最大化">▢</button>
          <button class="win-ctrl close" title="关闭">✕</button>
        </div>
      </div>
      <div class="window-body"></div>
      <div class="resize-handle"></div>`;
    winArea.appendChild(el);

    const win = { id, appId: app.id, el, minimized: false, maximized: false, x, y, w, h };
    state.windows.set(id, win);

    app.render($('.window-body', el), win);

    // Controls
    $('.min', el).onclick = () => toggleMinimize(id);
    $('.max', el).onclick = () => toggleMaximize(id);
    $('.close', el).onclick = () => closeWindow(id);

    // Focus on click
    el.addEventListener('mousedown', () => focusWindow(id));

    // Drag
    makeDraggable(el, win);
    makeResizable(el, win);

    renderTaskbar();
    focusWindow(id);
  }

  function focusWindow(id) {
    const win = state.windows.get(id); if (!win) return;
    state.windows.forEach(w => w.el.classList.remove('focused'));
    win.el.classList.add('focused');
    win.el.style.zIndex = ++state.z;
    if (win.minimized) { win.minimized = false; win.el.style.display = ''; }
    renderTaskbar();
  }

  function toggleMinimize(id) {
    const win = state.windows.get(id); if (!win) return;
    win.minimized = !win.minimized;
    win.el.style.display = win.minimized ? 'none' : '';
    if (!win.minimized) focusWindow(id);
    renderTaskbar();
  }

  function toggleMaximize(id) {
    const win = state.windows.get(id); if (!win) return;
    win.maximized = !win.maximized;
    win.el.classList.toggle('maximized', win.maximized);
    $('.max', win.el).textContent = win.maximized ? '❐' : '▢';
    focusWindow(id);
  }

  function closeWindow(id) {
    const win = state.windows.get(id); if (!win) return;
    win.el.remove();
    state.windows.delete(id);
    renderTaskbar();
  }

  function makeDraggable(el, win) {
    const bar = $('.titlebar', el);
    let sx, sy, ox, oy, dragging = false;
    bar.addEventListener('mousedown', e => {
      if (e.target.closest('.win-controls')) return;
      if (win.maximized) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop;
      el.style.transition = 'none';
      e.preventDefault();
    });
    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      let nx = ox + (e.clientX - sx), ny = oy + (e.clientY - sy);
      nx = Math.max(0, Math.min(window.innerWidth - 100, nx));
      ny = Math.max(0, Math.min(window.innerHeight - 100, ny));
      el.style.left = nx + 'px'; el.style.top = ny + 'px';
      win.x = nx; win.y = ny;
    });
    window.addEventListener('mouseup', () => { dragging = false; el.style.transition = ''; });
  }

  function makeResizable(el, win) {
    const handle = $('.resize-handle', el);
    let sx, sy, sw, sh, resizing = false;
    handle.addEventListener('mousedown', e => {
      if (win.maximized) return;
      resizing = true; sx = e.clientX; sy = e.clientY;
      sw = el.offsetWidth; sh = el.offsetHeight;
      e.preventDefault(); e.stopPropagation();
    });
    window.addEventListener('mousemove', e => {
      if (!resizing) return;
      const nw = Math.max(320, sw + (e.clientX - sx));
      const nh = Math.max(200, sh + (e.clientY - sy));
      el.style.width = nw + 'px'; el.style.height = nh + 'px';
      win.w = nw; win.h = nh;
    });
    window.addEventListener('mouseup', () => { resizing = false; });
  }

  /* ---------- Taskbar running apps ---------- */
  function renderTaskbar() {
    const box = $('#runningApps');
    box.innerHTML = '';
    state.windows.forEach(win => {
      const app = apps[win.appId];
      const btn = document.createElement('button');
      btn.className = 'task-icon' + (win.el.classList.contains('focused') && !win.minimized ? ' active' : '');
      btn.title = app.name;
      btn.innerHTML = app.icon;
      btn.onclick = () => {
        if (win.minimized) { toggleMinimize(win.id); }
        else if (win.el.classList.contains('focused')) { toggleMinimize(win.id); }
        else { focusWindow(win.id); }
      };
      box.appendChild(btn);
    });
  }

  /* ---------- Start menu ---------- */
  const startMenu = $('#startMenu');
  const startBtn = $('#startBtn');
  const pinnedList = [
    { id: 'edge', n: 'Edge', i: '🌐' }, { id: 'explorer', n: '文件资源管理器', i: '📁' },
    { id: 'settings', n: '设置', i: '⚙️' }, { id: 'notepad', n: '记事本', i: '📝' },
    { id: 'calc', n: '计算器', i: '🧮' }, { id: 'photos', n: '照片', i: '🖼️' },
    { id: 'store', n: '应用商店', i: '🛍️' }, { id: 'recycle', n: '回收站', i: '🗑️' },
    { id: 'search', n: '搜索', i: '🔍' }, { id: 'weather', n: '天气', i: '☀️' },
    { id: 'clock', n: '时钟', i: '⏰' }, { id: 'camera', n: '相机', i: '📷' },
  ];
  const recommended = [
    { n: '工作报告.docx', i: '📝', t: '最近' }, { n: '预算.xlsx', i: '📊', t: '昨天' },
    { n: '截图.png', i: '🖼️', t: '2 小时前' }, { n: '安装包.exe', i: '⚙️', t: '今天' },
  ];

  // register stub apps so start menu items open something
  ['weather','clock','camera'].forEach(id => registerApp({
    id, name: {weather:'天气',clock:'时钟',camera:'相机'}[id],
    icon: {weather:'☀️',clock:'⏰',camera:'📷'}[id],
    render(el) {
      const info = {
        weather: '<h2 style="font-weight:300">☀️ 24°</h2><p style="color:var(--text-dim)">晴朗 · 北京</p><p style="margin-top:20px;color:var(--text-dim);font-size:13px">今日：18° ~ 27°<br>空气质量：优</p>',
        clock: () => { const n=new Date(); return `<h2 style="font-weight:300;font-size:42px">${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}</h2><p style="color:var(--text-dim)">${weekday[n.getDay()]} · ${n.getFullYear()}年${n.getMonth()+1}月${n.getDate()}日</p>`; },
        camera: '<div style="font-size:60px;text-align:center;padding:20px">📷</div><p style="text-align:center;color:var(--text-dim)">未检测到摄像头</p>',
      };
      const c = info[id];
      el.innerHTML = `<div style="padding:30px">${typeof c==='function'?c():c}</div>`;
      if (id==='clock') {
        const t = setInterval(() => { const h2 = el.querySelector('h2'); if(h2){const n=new Date();h2.textContent=`${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;} else clearInterval(t); }, 1000);
      }
    }
  }));

  function renderStartMenu(filter = '') {
    const f = filter.trim().toLowerCase();
    const list = pinnedList.filter(p => !f || p.n.toLowerCase().includes(f) || p.id.includes(f));
    $('#pinnedApps').innerHTML = list.map(p =>
      `<div class="pinned-app" data-app="${p.id}"><div class="pico">${p.i}</div><div class="plbl">${p.n}</div></div>`
    ).join('') || '<div style="color:var(--text-dim);font-size:12px;padding:10px">无匹配结果</div>';
    $('#recommendedItems').innerHTML = recommended.map(r =>
      `<div class="rec-item"><span class="rico">${r.i}</span><div class="rinfo">${r.n}<small>${r.t}</small></div></div>`
    ).join('');
    $$('.pinned-app', startMenu).forEach(a => a.onclick = () => { openApp(a.dataset.app); toggleStart(false); });
    $$('.rec-item', startMenu).forEach(r => r.onclick = () => { openApp('notepad'); toggleStart(false); });
  }
  renderStartMenu();

  function toggleStart(force) {
    const will = force === undefined ? startMenu.classList.contains('hidden') : force;
    startMenu.classList.toggle('hidden', !will);
    startBtn.classList.toggle('active', will);
    if (will) { $('#startSearch').value = ''; renderStartMenu(); setTimeout(()=>$('#startSearch').focus(),50); }
  }
  startBtn.onclick = (e) => { e.stopPropagation(); toggleStart(); };
  $('#startSearch').addEventListener('input', e => renderStartMenu(e.target.value));
  $$('.power-btn').forEach(b => b.onclick = () => {
    const a = b.dataset.action;
    if (a === 'shutdown' || a === 'restart' || a === 'sleep') {
      shutdownScreen(a);
    }
  });

  function shutdownScreen(action) {
    const overlay = document.createElement('div');
    overlay.className = 'boot-overlay';
    const msg = { shutdown: '正在关机…', restart: '正在重启…', sleep: '正在进入睡眠…' }[action];
    overlay.innerHTML = `<svg viewBox="0 0 24 24" style="width:60px;height:60px;color:#fff"><path fill="currentColor" d="M13 3h-2v10h2V3zm4.83 2.17l-1.42 1.42A6.92 6.92 0 0119 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.17.99-4.11 2.58-5.42L6.17 5.17A8.96 8.96 0 003 12c0 4.97 4.03 9 9 9s9-4.03 9-9c0-2.74-1.23-5.18-3.17-6.83z"/></svg><div class="boot-spinner"></div><div style="color:#fff;font-size:14px">${msg}</div>`;
    document.body.appendChild(overlay);
    setTimeout(() => {
      if (action === 'shutdown') {
        overlay.innerHTML = `<div style="color:#fff;font-size:13px">已关机。点击重新启动。</div>`;
        overlay.style.cursor = 'pointer';
        overlay.onclick = () => location.reload();
      } else {
        location.reload();
      }
    }, 2200);
    toggleStart(false);
  }

  /* ---------- Desktop icons ---------- */
  const desktopIcons = [
    { id: 'explorer', n: '此电脑', i: '💻' },
    { id: 'recycle', n: '回收站', i: '🗑️' },
    { id: 'edge', n: 'Edge', i: '🌐' },
    { id: 'notepad', n: '记事本', i: '📝' },
    { id: 'photos', n: '照片', i: '🖼️' },
  ];
  const dibox = $('#desktopIcons');
  dibox.innerHTML = desktopIcons.map(d => `<div class="desktop-icon" data-app="${d.id}"><div class="ico">${d.i}</div><div class="lbl">${d.n}</div></div>`).join('');
  $$('.desktop-icon', dibox).forEach(ic => {
    ic.onclick = (e) => { e.stopPropagation(); $$('.desktop-icon', dibox).forEach(x=>x.classList.remove('selected')); ic.classList.add('selected'); };
    ic.ondblclick = () => openApp(ic.dataset.app);
  });

  /* ---------- Context menu ---------- */
  const ctxMenu = $('#contextMenu');
  const desktop = $('#desktop');
  desktop.addEventListener('contextmenu', e => {
    if (e.target.closest('.window') || e.target.closest('.taskbar') || e.target.closest('.start-menu') || e.target.closest('.context-menu')) return;
    e.preventDefault();
    const items = [
      { i: '🔄', l: '刷新', a: () => location.reload() },
      { i: '👁️', l: '查看', a: () => {} },
      { i: '↕️', l: '排序方式', a: () => {} },
      { sep: true },
      { i: '🖼️', l: '个性化', a: () => openApp('settings') },
      { i: '📺', l: '显示设置', a: () => openApp('settings') },
      { sep: true },
      { i: '🌓', l: state.theme==='dark'?'切换浅色主题':'切换深色主题', a: () => applyTheme(state.theme==='dark'?'light':'dark') },
    ];
    ctxMenu.innerHTML = items.map(it => it.sep ? '<div class="ctx-sep"></div>' :
      `<div class="ctx-item" data-i="${items.indexOf(it)}"><span class="cico">${it.i}</span><span>${it.l}</span></div>`).join('');
    $$('.ctx-item', ctxMenu).forEach(c => c.onclick = () => { ctxMenu.classList.add('hidden'); items[c.dataset.i].a(); });
    ctxMenu.classList.remove('hidden');
    const rect = ctxMenu.getBoundingClientRect();
    let x = e.clientX, y = e.clientY;
    if (x + rect.width > window.innerWidth) x = window.innerWidth - rect.width - 5;
    if (y + rect.height > window.innerHeight) y = window.innerHeight - rect.height - 5;
    ctxMenu.style.left = x + 'px'; ctxMenu.style.top = y + 'px';
  });
  document.addEventListener('click', () => {
    ctxMenu.classList.add('hidden');
    $$('.desktop-icon', dibox).forEach(x=>x.classList.remove('selected'));
  });

  /* ---------- Global clicks: close start ---------- */
  document.addEventListener('click', e => {
    if (!startMenu.classList.contains('hidden') && !e.target.closest('.start-menu') && !e.target.closest('#startBtn')) {
      toggleStart(false);
    }
  });

  /* ---------- Taskbar app buttons ---------- */
  $$('.taskbar .task-icon[data-app]').forEach(b => b.onclick = () => openApp(b.dataset.app));
  $('#showDesktopBtn').onclick = () => {
    state.windows.forEach(w => { if (!w.minimized) toggleMinimize(w.id); });
  };

  /* ---------- Lock screen unlock ---------- */
  const lock = $('#lockScreen');
  function unlock() {
    lock.classList.add('go');
    $('#desktop').classList.remove('hidden');
    setTimeout(() => lock.classList.add('hidden'), 500);
  }
  lock.addEventListener('click', unlock);
  document.addEventListener('keydown', e => { if (!lock.classList.contains('hidden')) unlock(); });

  /* ---------- Boot sequence on very first load (optional, skip to keep snappy) ---------- */
  // Directly show lock screen.
})();
