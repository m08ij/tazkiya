/* استخراج نص المراجع داخل متصفح المدرّب. لا يُرفع الملف نفسه، بل نص صفحاته فقط. يُحمَّل عند الحاجة. */
const V = new URL('./vendor/', import.meta.url).href;
const arabic = s => (s.match(/[\u0621-\u064A\uFE70-\uFEFC]/g) || []).length;
const good = s => { const a = arabic(s), all = s.replace(/\s/g, '').length; return all > 60 && (a / all > .45 || /[a-z]{3}/i.test(s) && (s.match(/[a-z]/gi) || []).length / all > .6); };
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no({ code: 'load' }); document.head.append(s); });

async function text(file, send) {
  const P = (await file.text()).replace(/\r/g, '').split('\f').flatMap(p => p.length > 7500 ? p.match(/[\s\S]{1,1800}(?=\s|$)/g) : [p]);
  await send(P.map((t, i) => ({ n: i + 1, t })), P.length, false);
}

/* file، الصفحات المحفوظة سابقًا، send(pages,total,scanned)، step(done,total,scan)، stop() */
export async function extract(file, have, send, step, stop) {
  if (/\.txt$/i.test(file.name)) return text(file, send);
  const pdf = await import(V + 'pdf/pdf.min.mjs'); pdf.GlobalWorkerOptions.workerSrc = V + 'pdf/pdf.worker.min.mjs';
  const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: V + 'pdf/wasm/', isEvalSupported: false }).promise, total = Math.min(doc.numPages, 2000);
  const todo = []; for (let n = 1; n <= total; n++) if (!have.has(n)) todo.push(n);
  let done = total - todo.length, scan = false, buf = [], ocr = [], chain = Promise.resolve(), fail = null;
  const flush = min => { if (buf.length < min || !buf.length) return chain; const L = buf.splice(0), s = scan; return chain = chain.then(() => send(L, total, s)).catch(e => { fail ||= e; }); };
  const engine = async () => {
    if (!window.Tesseract) await (engine.load ||= script(V + 'ocr/tesseract.min.js'));
    const w = await window.Tesseract.createWorker('ara', 1, { workerPath: V + 'ocr/worker.min.js', corePath: V + 'ocr', langPath: V + 'ocr', workerBlobURL: false }); await w.setParameters({ tessedit_pageseg_mode: '3' }); ocr.push(w); return w;
  };
  const read = async (n, own) => {
    const page = await doc.getPage(n); let t = '';
    try { for (const i of (await page.getTextContent()).items) t += (i.str || '') + (i.hasEOL ? '\n' : ''); } catch { /* بلا طبقة نص */ }
    t = t.normalize('NFKC');
    if (!good(t)) {
      const v0 = page.getViewport({ scale: 1 }), v = page.getViewport({ scale: 1150 / v0.width }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
      const x = c.getContext('2d', { willReadFrequently: true }); await page.render({ canvas: c, canvasContext: x, viewport: v, background: '#fff' }).promise;
      // أبيض وأسود مع شدّ التباين، فيختفي لون الورق
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data; let ink = 0; for (let i = 0; i < d.length; i += 4) { const g = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, o = Math.max(0, Math.min(255, (g - 40) * 1.55)); if (o < 128) ink++; d[i] = d[i + 1] = d[i + 2] = o; }
      if (ink < c.width * c.height * .002) t = ''; else { x.putImageData(im, 0, 0); scan = true; own.w ||= await engine(); const r = await own.w.recognize(c); t = r.data.confidence < 35 ? '' : r.data.text; }
      c.width = c.height = 0;
    }
    page.cleanup(); buf.push({ n, t: t.slice(0, 8000) }); step(++done, total, scan); flush(8);
  };
  try {
    step(done, total, false); const k = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1, (navigator.deviceMemory || 4) >= 4 ? 4 : 1));
    await Promise.all(Array.from({ length: k }, async () => { const own = {}; while (todo.length && !stop() && !fail) await read(todo.shift(), own); }));
    await flush(1); await chain; if (fail) throw fail; return { done, total, scan };
  } finally { ocr.forEach(w => w.terminate()); doc.loadingTask?.destroy?.(); }
}
