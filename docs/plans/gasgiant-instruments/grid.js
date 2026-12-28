// Draws a page's close view into a grid of cells, for the sheet of every direction.
window.__grid = async (cells, cols = 3) => {
  window.__ok = 0; const src = document.getElementById('near'), w = 1000, h = 712; document.querySelector('#sheet')?.remove();
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.id = 'sheet'; c.width = w*cols; c.height = h*Math.ceil(cells.length/cols); c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:auto;z-index:99;background:#000'; document.body.append(c);
  for (const [a, b] of cells) { if (window.study) await study.show(a, b); else { document.getElementById('which').children[a].click(); document.getElementById('deep').children[b].click(); await new Promise(r => setTimeout(r, 30)); } g.drawImage(src, (__ok%cols)*w, Math.floor(__ok/cols)*h, w, h); window.__ok++; }
};
