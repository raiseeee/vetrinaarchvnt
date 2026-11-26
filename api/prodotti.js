const cfg = require('./config');

const lista = v => Array.isArray(v) ? v
  : (v == null || v === '') ? []
  : String(v).split(/[,;/]/).map(s => s.trim()).filter(Boolean);

module.exports = async (req, res) => {
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_KEY;
  if (!base || !key) return res.status(500).json({ errore: 'Mancano SUPABASE_URL o SUPABASE_KEY' });
  const H = { apikey: key, Authorization: `Bearer ${key}` };
  const biz = process.env.BUSINESS_ID ? `&business_id=eq.${process.env.BUSINESS_ID}` : '';
  const get = async path => {
    const r = await fetch(`${base}/rest/v1/${path}`, { headers: H });
    if (!r.ok) throw new Error(`${path.split('?')[0]}: ${await r.text()}`);
    return r.json();
  };

  try {
    const [items, foto, vendite] = await Promise.all([
      get(`items?select=*&order=created_at.desc&limit=1000${biz}`),
      get(`item_photos?select=item_id,storage_path,position&order=position.asc&limit=5000${biz}`),
      get(`sales?select=item_id&limit=5000${biz}`)
    ]);

    const venduti = new Set(vendite.map(s => s.item_id));
    const visibili = items.filter(i => cfg.mostra.includes(i.status) && !venduti.has(i.id));

    // tutte le foto di ogni articolo, in ordine di posizione
    const tutte = {};
    foto.forEach(f => { (tutte[f.item_id] = tutte[f.item_id] || []).push(f.storage_path); });

    // url delle foto (pubblici oppure firmati)
    const percorsi = [...new Set(visibili.flatMap(i => tutte[i.id] || []))];
    const url = {};
    if (cfg.bucketPubblico) {
      percorsi.forEach(p => { url[p] = `${base}/storage/v1/object/public/${cfg.bucket}/${p}`; });
    } else if (percorsi.length) {
      const r = await fetch(`${base}/storage/v1/object/sign/${cfg.bucket}`, {
        method: 'POST',
        headers: { ...H, 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresIn: 3600, paths: percorsi })
      });
      if (r.ok) (await r.json()).forEach(o => {
        if (o.signedURL) url[o.path] = `${base}/storage/v1${o.signedURL}`;
      });
    }

    if (req.query && req.query.debug) {
      const perStato = {};
      items.forEach(i => { perStato[i.status] = (perStato[i.status] || 0) + 1; });
      return res.status(200).json({ articoli_letti: items.length, per_stato: perStato,
        venduti_in_sales: vendite.length, foto_lette: foto.length, visibili: visibili.length,
        foto_firmate: Object.keys(url).length, business_filtro: !!process.env.BUSINESS_ID });
    }

    const out = visibili.map(i => ({
      foto: (tutte[i.id] || []).map(x => url[x]).filter(Boolean),
      categoria: i.category || undefined,
      marca: i.brand || undefined,
      titolo: [i.brand, i.category].filter(Boolean).join(' ') || i.code || undefined,
      prezzo: i.expected_price_cents != null ? i.expected_price_cents / 100 : undefined,
      colore: lista(i.color),          // funziona se aggiungi una colonna "color" a items
      taglie: lista(i.size)
    }));

    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    res.status(200).json(out);
  } catch (e) {
    res.status(500).json({ errore: String(e) });
  }
};
