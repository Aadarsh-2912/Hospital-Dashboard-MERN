window.__scan = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', {willReadFrequently:true});
  const rgba = (c) => { cx.clearRect(0,0,1,1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0,0,1,1); const d = cx.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; };
  const base = rgba(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#fff');
  const lum = ([r,g,b]) => { const f = v => { v/=255; return v<=.03928? v/12.92 : Math.pow((v+.055)/1.055,2.4); }; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
  const out = {};
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.backdrop') || el.closest('svg')) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
    const chain = []; for (let n = el; n; n = n.parentElement) { const bg = rgba(getComputedStyle(n).backgroundColor); if (bg[3] > 0) chain.push(bg); if (bg[3] >= 1) break; }
    let col = base.slice(0,3); for (const bg of chain.reverse()) col = col.map((v,i) => bg[i]*bg[3] + v*(1-bg[3]));
    const fg = rgba(cs.color); let eff = fg.slice(0,3).map((v,i)=> v*fg[3] + col[i]*(1-fg[3]));
    let op = 1; for (let n = el; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;
    if (op < 0.05) continue;
    eff = eff.map((v,i)=> v*op + col[i]*(1-op));
    const L1 = lum(eff), L2 = lum(col); const cr = (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    if (cr < 3) { const k = el.tagName.toLowerCase()+'.'+(el.className||'').toString().split(' ').slice(0,2).join('.'); out[k] ||= {cr: +cr.toFixed(2), text: el.textContent.trim().slice(0,28)}; }
  }
  return out;
};
