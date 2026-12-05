// Molduras do mural. Nome, textos, cores e artes vêm de config.js (window.PAINEL).
// Cada moldura tem uma "janela" (hole) onde a câmera aparece e uma função que desenha o SVG por cima.
// A moldura é montada num canvas em 3 camadas: SVG de base, artes (imagens) e SVG de cima.
// Só as fontes vão dentro do SVG; as artes são desenhadas direto no canvas (bem mais leve no celular).
(function () {
  const W = 1080, H = 1620;
  const C = window.PAINEL || { nome: 'Mural de Fotos', moldura: {}, cores: { destaque: '#FF2E93', destaqueClaro: '#C8A2FF', destaqueEscuro: '#7B2CBF', texto: '#1E1B2E' } };
  const K = C.cores;
  const PINK = K.destaque, LILAC = K.destaqueClaro, PURPLE = K.destaqueEscuro, INK = '#0A0612';
  const STAR = C.aniversariante || C.nome;
  const AGE = C.idade ? String(C.idade) : '';
  const TAG = ((C.moldura && C.moldura.linha1) || C.nome || '').toUpperCase();
  const ART = C.artes || {};
  const DISP = `'PS Anton', Impact, 'Haettenschweiler', 'Arial Narrow Bold', 'Arial Black', sans-serif`;
  const NEON = `'PS Monoton', 'PS Anton', Impact, sans-serif`;
  const SANS = `'Helvetica Neue', Helvetica, Arial, sans-serif`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

  // ---------- Carregamento de fontes e artes ----------
  const IMG = {}; let FONTS = '';
  const loadImg = (url) => new Promise((res) => { if (!url) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
  function toDataURL(blob) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); }); }
  async function fetchData(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return toDataURL(await r.blob()); }
  async function loadFont(family, local, google) {
    let src = null;
    try { src = await fetchData(local); } catch {}
    if (!src) {
      try {
        const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${google}&display=swap`)).text();
        const block = css.split('@font-face').find((b) => /U\+0000-00FF/.test(b)) || css;
        const m = block.match(/url\((https:[^)]+\.woff2)\)/);
        if (m) src = await fetchData(m[1]);
      } catch {}
    }
    if (src) FONTS += `@font-face{font-family:'${family}';src:url(${src}) format('woff2');}`;
  }
  const ready = Promise.all([
    loadFont('PS Anton', '/fonts/anton.woff2', 'Anton'),
    loadFont('PS Monoton', '/fonts/monoton.woff2', 'Monoton'),
    loadImg(ART.faixaGrupo).then((im) => { IMG.faixa = im; }),
    loadImg(ART.aniversariante).then((im) => { IMG.sarah = im; }),
    loadImg(ART.recorteAniversariante).then((im) => { IMG.sarahCut = im; }),
    loadImg(ART.recorteGrupo).then((im) => { IMG.grupoCut = im; }),
  ]).catch(() => {});

  // ---------- Utilitários ----------
  function rr(x, y, w, h, r) {
    return `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
  }
  const holePath = (h, r) => rr(h.x, h.y, h.w, h.h, r);
  const paper = (fill, hp) => `<path fill-rule="evenodd" fill="${fill}" d="M0 0 H${W} V${H} H0 Z ${hp}"/>`;
  function shortName(name, max = 18) { const n = (name || '').trim(); return n.length > max ? n.slice(0, max - 1) + '…' : n; }
  const guest = (name) => esc(shortName(name).toUpperCase() || 'CONVIDADO VIP');
  const fit = (text, width, maxSize, ratio = 0.5) => Math.min(maxSize, Math.floor(width / Math.max(1, String(text).length * ratio)));
  // Título grande com largura travada: mesma diagramação com ou sem a fonte carregada
  function big(text, x, y, size, maxW, attrs = '', anchor = 'start') {
    const t = String(text), natural = t.length * size * 0.47, w = Math.min(maxW, natural);
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${DISP}" font-size="${size}" textLength="${w.toFixed(0)}" lengthAdjust="spacingAndGlyphs" ${attrs}>${esc(t)}</text>`;
  }
  const spark = (x, y, s, fill, op = 1) => `<path d="M ${x} ${y - s} C ${x + s * .12} ${y - s * .12} ${x + s * .12} ${y - s * .12} ${x + s} ${y} C ${x + s * .12} ${y + s * .12} ${x + s * .12} ${y + s * .12} ${x} ${y + s} C ${x - s * .12} ${y + s * .12} ${x - s * .12} ${y + s * .12} ${x - s} ${y} C ${x - s * .12} ${y - s * .12} ${x - s * .12} ${y - s * .12} ${x} ${y - s} Z" fill="${fill}" opacity="${op}"/>`;
  function barcode(x, y, w, h, color, seed = 7) {
    let s = seed, out = '', cx = x;
    while (cx < x + w - 4) { s = (s * 16807) % 2147483647; const bw = 2 + (s % 6); out += `<rect x="${cx}" y="${y}" width="${bw}" height="${h}" fill="${color}"/>`; cx += bw + 2 + (s % 4); }
    return out;
  }
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><style>${FONTS}</style>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity=".35"/></filter>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    ${defs}</defs>${body}</svg>`;
  // Fita adesiva / etiqueta inclinada
  const tape = (cx, cy, w, h, rot, fill, text, tc = '#fff', size = 34) => `<g transform="translate(${cx} ${cy}) rotate(${rot})" filter="url(#soft)">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${fill}"/>
    ${text ? `<text x="0" y="${size * .36}" text-anchor="middle" font-family="${DISP}" font-size="${size}" letter-spacing="3" fill="${tc}">${text}</text>` : ''}</g>`;

  // Palco (fundo das molduras de realidade aumentada)
  function stageSVG(seed = 11) {
    let s2 = seed; const r = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    let sp = '';
    for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * 1150; sp += r() < 0.3 ? spark(x, y, 6 + r() * 14, r() < 0.5 ? '#FFFFFF' : LILAC, 0.5 + r() * 0.5) : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 3).toFixed(1)}" fill="#FFFFFF" opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`; }
    const beam = (x, ang, color, op) => `<polygon transform="rotate(${ang} ${x} 40)" points="${x - 14},40 ${x + 14},40 ${x + 260},1500 ${x - 260},1500" fill="url(#bm${color})" opacity="${op}"/>`;
    let truss = ''; for (let i = 0; i < 13; i++) { const x = 60 + i * 80; truss += `<circle cx="${x}" cy="60" r="14" fill="url(#lamp)"/><circle cx="${x}" cy="60" r="5" fill="#FFFFFF"/>`; }
    return svg(`
      <radialGradient id="sky" cx=".5" cy=".42" r=".85"><stop offset="0" stop-color="#4A1C86"/><stop offset=".5" stop-color="#1E0A3A"/><stop offset="1" stop-color="#07030D"/></radialGradient>
      <linearGradient id="bmP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PINK}" stop-opacity=".75"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></linearGradient>
      <linearGradient id="bmL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LILAC}" stop-opacity=".7"/><stop offset="1" stop-color="${LILAC}" stop-opacity="0"/></linearGradient>
      <linearGradient id="bmW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".45"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
      <radialGradient id="lamp"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="${LILAC}" stop-opacity=".8"/><stop offset="1" stop-color="${LILAC}" stop-opacity="0"/></radialGradient>
      <radialGradient id="floorG" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="${PINK}" stop-opacity=".85"/><stop offset=".45" stop-color="#8E3BD8" stop-opacity=".6"/><stop offset="1" stop-color="#1E0A3A" stop-opacity="0"/></radialGradient>
      <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A0F4D"/><stop offset="1" stop-color="#0B0416"/></linearGradient>
      <radialGradient id="haze" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>`, `
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${sp}
      ${beam(150, -14, 'P', .9)}${beam(930, 14, 'L', .9)}${beam(540, 0, 'W', .7)}${beam(330, -6, 'L', .5)}${beam(750, 6, 'P', .5)}
      <rect x="0" y="40" width="${W}" height="40" fill="#120720"/>${truss}
      <ellipse cx="300" cy="900" rx="420" ry="260" fill="url(#haze)"/><ellipse cx="820" cy="1000" rx="420" ry="240" fill="url(#haze)"/>
      <path d="M0 1330 Q 540 1250 1080 1330 V 1620 H 0 Z" fill="url(#deck)"/>
      <ellipse cx="540" cy="1420" rx="620" ry="190" fill="url(#floorG)"/>
      <path d="M0 1330 Q 540 1250 1080 1330" fill="none" stroke="${LILAC}" stroke-opacity=".7" stroke-width="4"/>`);
  }
  // Silhueta genérica (miniaturas das molduras de realidade aumentada)
  const silhouette = `<g fill="#6B5A8E" opacity=".9"><circle cx="540" cy="760" r="170"/><path d="M 200 1620 Q 200 980 540 980 Q 880 980 880 1620 Z"/></g>`;

  // ---------- Ano Novo: dourado, prata e branco ----------
  const YEAR = String(C.ano || '2027');
  const GOLD = K.destaque, SILVER = K.destaqueClaro;
  const goldDefs = `
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".35" stop-color="#E8C55A"/><stop offset=".6" stop-color="#B8912F"/><stop offset=".85" stop-color="#F6DE8A"/><stop offset="1" stop-color="#9C7A24"/></linearGradient>
    <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#C9CBD2"/><stop offset=".7" stop-color="#8E919B"/><stop offset="1" stop-color="#E9EAEE"/></linearGradient>
    <radialGradient id="night" cx=".5" cy=".15" r="1.1"><stop offset="0" stop-color="#1D1A12"/><stop offset=".55" stop-color="#0B0B0F"/><stop offset="1" stop-color="#050506"/></radialGradient>`;
  // Fogos de artifício (raios + pontinhos)
  function burst(cx, cy, r, color, n = 18, seed = 1) {
    let s2 = seed, out = '';
    const rnd = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + rnd() * 0.15, r1 = r * (0.25 + rnd() * 0.1), r2 = r * (0.8 + rnd() * 0.2);
      const x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1, x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
      out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${(r / 60).toFixed(1)}" stroke-linecap="round" opacity=".9"/>`;
      out += `<circle cx="${(cx + Math.cos(a) * r * 1.08).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 1.08).toFixed(1)}" r="${(r / 42).toFixed(1)}" fill="${color}"/>`;
    }
    return out + `<circle cx="${cx}" cy="${cy}" r="${(r / 18).toFixed(1)}" fill="#FFFFFF"/>`;
  }
  function confetti(h, seed, count, colors) {
    let s2 = seed, out = '';
    const rnd = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (!outside(h, x, y, 14)) continue;
      const c = colors[Math.floor(rnd() * colors.length)], w = 8 + rnd() * 16, a = Math.round(rnd() * 180);
      out += rnd() < 0.4 ? `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(w / 3).toFixed(1)}" fill="${c}"/>`
        : `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(w * 0.4).toFixed(0)}" fill="${c}" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
    return out;
  }
  const outside = (h, x, y, pad = 20) => !(x > h.x - pad && x < h.x + h.w + pad && y > h.y - pad && y < h.y + h.h + pad);

  const FRAMES = [
    // ---------------------------------------------------------------- 1. LEVE DOURADA (grupos)
    {
      id: 'leve-dourada', nome: 'Leve dourada',
      hole: { x: 22, y: 22, w: 1036, h: 1514 },
      draw() {
        const hp = holePath(this.hole, 22);
        return svg(goldDefs, `
          ${paper('url(#night)', hp)}
          <path d="${hp}" fill="none" stroke="url(#gold)" stroke-width="4"/>
          ${spark(330, 1578, 12, GOLD)}${spark(750, 1578, 12, GOLD)}
          <text x="${W / 2}" y="1592" text-anchor="middle" font-family="${DISP}" font-size="46" letter-spacing="10" fill="url(#gold)">FELIZ ${esc(YEAR)}</text>`);
      },
    },
    // ---------------------------------------------------------------- 2. 2027 GIGANTE
    {
      id: 'ano-gigante', nome: `${YEAR} gigante`,
      hole: { x: 40, y: 300, w: 1000, h: 1200 },
      draw() {
        const h = this.hole, hp = holePath(h, 26);
        return svg(goldDefs, `
          ${paper('url(#night)', hp)}
          ${confetti(h, 7, 70, ['#E8C55A', '#F6DE8A', '#C9CBD2', '#FFFFFF'])}
          <text x="${W / 2}" y="262" text-anchor="middle" font-family="${DISP}" font-size="300" letter-spacing="10" textLength="900" lengthAdjust="spacingAndGlyphs" fill="url(#gold)" stroke="#FFF4C2" stroke-width="2">${esc(YEAR)}</text>
          <path d="${hp}" fill="none" stroke="url(#gold)" stroke-width="6"/>
          <text x="${W / 2}" y="1574" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="30" letter-spacing="14" fill="url(#silver)">${esc(TAG)}</text>`);
      },
    },
    // ---------------------------------------------------------------- 3. FOGOS
    {
      id: 'fogos', nome: 'Fogos',
      hole: { x: 70, y: 230, w: 940, h: 1160 },
      draw() {
        const h = this.hole, hp = holePath(h, 30);
        return svg(goldDefs, `
          ${paper('url(#night)', hp)}
          ${burst(150, 130, 120, '#E8C55A', 20, 3)}${burst(930, 110, 95, '#E9EAEE', 18, 5)}${burst(540, 60, 70, '#F6DE8A', 16, 9)}
          ${burst(110, 1500, 90, '#E9EAEE', 16, 11)}${burst(975, 1490, 110, '#E8C55A', 20, 13)}
          <path d="${hp}" fill="none" stroke="url(#silver)" stroke-width="5"/>
          <text x="${W / 2}" y="1490" text-anchor="middle" font-family="${DISP}" font-size="78" letter-spacing="6" fill="url(#gold)">FELIZ ANO NOVO</text>
          <text x="${W / 2}" y="1560" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="28" letter-spacing="12" fill="#FFFFFFcc">${esc((C.grupo || '').toUpperCase())} · ${esc(YEAR)}</text>`);
      },
    },
    // ---------------------------------------------------------------- 4. POLAROID PRATA
    {
      id: 'polaroid', nome: 'Polaroid prata',
      hole: { x: 70, y: 70, w: 940, h: 1180 },
      draw() {
        const h = this.hole, hp = holePath(h, 6);
        return svg(goldDefs, `
          ${paper('#FBFAF6', hp)}
          ${confetti(h, 21, 90, ['#D4AF37', '#E8C55A', '#B7B9C2', '#8E919B'])}
          <path d="${hp}" fill="none" stroke="#E2DFD6" stroke-width="3"/>
          <text x="${W / 2}" y="1430" text-anchor="middle" font-family="${DISP}" font-size="150" letter-spacing="8" fill="url(#gold)">${esc(YEAR)}</text>
          <text x="${W / 2}" y="1520" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="32" letter-spacing="12" fill="#6E6A60">${esc(TAG)}</text>`);
      },
    },
  ];

  const byId = (id) => FRAMES.find((f) => f.id === id) || FRAMES[0];
  const loadSvg = (str) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('svg')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str); });
  async function svgImage(str) {
    try { return await loadSvg(str); } catch {}
    const noFilter = str.replace(/ filter="url\(#[^)]+\)"/g, '');
    try { return await loadSvg(noFilter); } catch {}
    return loadSvg(noFilter.replace(/<style>[\s\S]*?<\/style>/, ''));
  }

  // Desenha uma arte (cobrindo o retângulo), com topo esfumado e rotação opcionais
  function drawLayer(ctx, L) {
    const oc = document.createElement('canvas'); oc.width = L.w; oc.height = L.h;
    const o = oc.getContext('2d'), im = IMG[L.key];
    if (im) {
      const sx = im.naturalWidth * (L.cx0 || 0), sw = im.naturalWidth * ((L.cx1 ?? 1) - (L.cx0 || 0)), sh0 = im.naturalHeight;
      const sc = (L.fit === 'contain' ? Math.min : Math.max)(L.w / sw, L.h / sh0), dw = sw * sc, dh = sh0 * sc;
      const dx = L.halign === 'left' ? 0 : L.halign === 'right' ? L.w - dw : (L.w - dw) / 2;
      o.drawImage(im, sx, 0, sw, sh0, dx, L.align === 'top' ? 0 : L.align === 'bottom' ? L.h - dh : (L.h - dh) / 2, dw, dh);
    } else { o.fillStyle = PURPLE; o.fillRect(0, 0, L.w, L.h); }
    if (L.fadeTop) {
      o.globalCompositeOperation = 'destination-in';
      const g = o.createLinearGradient(0, 0, 0, L.h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(Math.min(1, L.fadeTop / L.h), 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      o.fillStyle = g; o.fillRect(0, 0, L.w, L.h);
    }
    if (L.fadeSides) {
      o.globalCompositeOperation = 'destination-in';
      const f = Math.min(0.49, L.fadeSides / L.w);
      const g = o.createLinearGradient(0, 0, L.w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(f, 'rgba(0,0,0,1)'); g.addColorStop(1 - f, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = g; o.fillRect(0, 0, L.w, L.h);
    }
    ctx.save();
    if (L.rot) { ctx.translate(L.cx, L.cy); ctx.rotate((L.rot * Math.PI) / 180); ctx.translate(-L.cx, -L.cy); }
    ctx.drawImage(oc, L.x, L.y);
    ctx.restore();
  }
  function placeholder(ctx, h) {
    const cx = h.x + h.w / 2, cy = h.y + h.h * 0.55, s = Math.min(h.w, h.h) / 900;
    ctx.fillStyle = '#3A2E52'; ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.fillStyle = '#6B5A8E';
    ctx.beginPath(); ctx.arc(cx, cy - 120 * s, 150 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 300 * s, h.y + h.h); ctx.quadraticCurveTo(cx - 300 * s, cy + 80 * s, cx, cy + 80 * s); ctx.quadraticCurveTo(cx + 300 * s, cy + 80 * s, cx + 300 * s, h.y + h.h); ctx.fill();
  }
  // Monta a moldura num canvas (scale < 1 para miniaturas)
  // Partes da moldura de realidade aumentada: fundo (palco + quem fica atrás) e frente
  const arCache = {};
  function arParts(id) {
    if (!arCache[id]) arCache[id] = (async () => {
      await ready;
      const f = byId(id);
      const back = document.createElement('canvas'); back.width = W; back.height = H;
      const b = back.getContext('2d');
      b.drawImage(await svgImage(f.bg()), 0, 0, W, H);
      (f.behind || []).forEach((L) => drawLayer(b, L));
      const front = document.createElement('canvas'); front.width = W; front.height = H;
      const fc = front.getContext('2d');
      (f.front || []).forEach((L) => drawLayer(fc, L));
      return { back, front };
    })();
    arCache[id].catch(() => { delete arCache[id]; });
    return arCache[id];
  }
  async function render(id, name, date, scale = 1, withPlaceholder = false) {
    if (byId(id).ar) {
      const { back, front } = await arParts(id);
      const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
      const ctx = c.getContext('2d'); ctx.scale(scale, scale);
      ctx.drawImage(back, 0, 0);
      if (withPlaceholder) ctx.drawImage(await svgImage(svg('', silhouette)), 0, 0, W, H);
      ctx.drawImage(front, 0, 0);
      return c;
    }
    await ready;
    const f = byId(id), c = document.createElement('canvas');
    c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    const ctx = c.getContext('2d'); ctx.scale(scale, scale);
    if (withPlaceholder) placeholder(ctx, f.hole);
    ctx.drawImage(await svgImage(f.draw(name, date)), 0, 0, W, H);
    (f.layers || []).forEach((L) => drawLayer(ctx, L));
    if (f.top) ctx.drawImage(await svgImage(f.top(name, date)), 0, 0, W, H);
    return c;
  }
  const frameImage = (id, name, date) => render(id, name, date, 1);
  const thumb = async (id, name) => (await render(id, name, '', 0.34, true)).toDataURL('image/jpeg', 0.86);

  // Globo espelhado (decoração)
  function discoSVG() {
    const cx = 100, cy = 140, r = 92, rows = 9; let tiles = '';
    for (let i = 0; i < rows; i++) {
      const lat = -Math.PI / 2 + (Math.PI * (i + 0.5)) / rows, y = cy + r * Math.sin(lat), rw = r * Math.cos(lat);
      const th = (Math.PI * r) / rows, cols = Math.max(4, Math.round((2 * rw) / th));
      for (let j = 0; j < cols; j++) {
        const x = cx - rw + (2 * rw * (j + 0.5)) / cols, w = ((2 * rw) / cols) * 0.86, lit = (i * 7 + j * 3) % 5;
        tiles += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - th * .43).toFixed(1)}" width="${w.toFixed(1)}" height="${(th * .86).toFixed(1)}" rx="1.5" fill="${['#FFFFFF', '#F6DE8A', '#D4AF37', '#B9B9C2', '#5E5E68'][lit]}"/>`;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><line x1="100" y1="0" x2="100" y2="48" stroke="#ffffff88" stroke-width="3"/><defs><clipPath id="psDiscoClip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><radialGradient id="psDiscoShine" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="${r}" fill="#202026"/><g clip-path="url(#psDiscoClip)">${tiles}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#psDiscoShine)"/></svg>`;
  }
  // Ícone do mural
  function logoSVG() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${PINK}"/><text x="50" y="62" text-anchor="middle" font-family="${DISP}" font-size="30" fill="#fff">${esc(String(C.ano || '★'))}</text></svg>`;
  }

  window.PainelFrame = { W, H, FRAMES, byId, render, frameImage, thumb, arParts, logoSVG, discoSVG, ready };
})();
