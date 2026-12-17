// AI Facebook / Instagram ads: connect Facebook → pick a product or upload photos → AI writes the text →
// owner edits → we create the campaign + ad set + ad in the owner's OWN ad account, PAUSED (nothing is spent).
// The owner starts it in Ads Manager. Server: n8n "Automorai - AI Ads" (/automorai/ads/accounts|draft|create).
import { useEffect, useMemo, useState } from 'react';

const API = 'https://n8n2.kingpurefood.com/webhook/automorai/ads';
const PRODUCTS_API = 'https://n8n2.kingpurefood.com/webhook/automorai/website-products';

type Page = { id: string; name: string };
type Account = { id: string; name: string; currency: string; status: number; pages: Page[] };
type Prod = { product_id?: string; title: string; price: number; images: string[] };
type Ad = { primary_text: string; headline: string; description: string; cta: string; age_min: number; age_max: number; location: string };

const CTA_LABEL: Record<string, string> = { SHOP_NOW: 'Shop now', ORDER_NOW: 'Order now', BOOK_NOW: 'Book now', LEARN_MORE: 'Learn more' };
const box: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf3', borderRadius: 14, padding: 18, marginBottom: 16 };
const h3: React.CSSProperties = { margin: '0 0 10px', fontSize: '0.98rem', color: '#12284c' };
const inp: React.CSSProperties = { width: '100%', padding: '9px 10px', border: '1px solid #dbe3f0', borderRadius: 8, fontSize: '0.88rem', boxSizing: 'border-box', background: '#fff', color: '#12284c' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5a6b85', margin: '10px 0 4px' };
const btn = (bg: string, fg = '#fff'): React.CSSProperties => ({ padding: '10px 16px', borderRadius: 10, border: 'none', background: bg, color: fg, fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem' });

export default function AdsTab({ slug, shopUrl, isDraft, authHeader, loadFb, fbConfigId, uploadImage }: {
  slug: string; shopUrl: string; isDraft: boolean;
  authHeader: () => Promise<Record<string, string>>;
  loadFb: () => Promise<any>; fbConfigId: string;
  uploadImage: (f: File) => Promise<string>;
}) {
  const [token, setToken] = useState('');
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [acct, setAcct] = useState('');
  const [page, setPage] = useState('');
  const [products, setProducts] = useState<Prod[]>([]);
  const [mode, setMode] = useState<'product' | 'photos'>('product');
  const [pid, setPid] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [lang, setLang] = useState<'bn' | 'en'>('bn');
  const [ad, setAd] = useState<Ad | null>(null);
  const [budget, setBudget] = useState('');
  const [days, setDays] = useState('3');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string; url?: string } | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadFb().catch(() => {}); }, []);
  useEffect(() => {
    setProducts([]); setPid(''); setAd(null); setMsg(null);
    if (!slug) return;
    fetch(`${PRODUCTS_API}?business_slug=${encodeURIComponent(slug)}`).then(r => r.json())
      .then(d => { const list: Prod[] = (d.products || []).filter((p: Prod) => p.product_id && p.images && p.images.length); setProducts(list); if (list[0]) setPid(list[0].product_id || ''); })
      .catch(() => {});
  }, [slug]);

  const account = accounts?.find(a => a.id === acct) || null;
  const product = products.find(p => p.product_id === pid) || null;
  const images = mode === 'product' ? (product ? product.images.slice(0, 1) : []) : photos;
  const link = mode === 'product' && product ? `${shopUrl.replace(/\/+$/, '')}/?p=${encodeURIComponent(product.product_id || '')}` : shopUrl;
  const cur = account?.currency || '';
  const total = useMemo(() => (Number(budget) || 0) * (parseInt(days, 10) || 0), [budget, days]);

  const connect = () => {
    setMsg(null);
    const FB = (window as any).FB;
    if (!FB) { setMsg({ ok: false, text: 'Facebook is still loading (or blocked by an ad-blocker). Wait a moment and click again.' }); loadFb().catch(() => {}); return; }
    FB.login((resp: any) => {
      const t = resp?.authResponse?.accessToken;
      if (!t) { setMsg({ ok: false, text: 'Facebook did not finish the login. Please click Connect with Facebook again.' }); return; }
      setToken(t); setBusy('accounts');
      (async () => {
        try {
          const r = await fetch(`${API}/accounts`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({ business_slug: slug, fb_token: t }) });
          const d = await r.json();
          if (!d.success) setMsg({ ok: false, text: d.error || 'Could not read your ad accounts.' });
          else if (!d.accounts.length) setMsg({ ok: false, text: 'No ad account found. Create one in Meta Ads Manager (adsmanager.facebook.com), then connect again.' });
          else {
            setAccounts(d.accounts);
            const first = d.accounts.find((a: Account) => a.status === 1 && a.pages.length) || d.accounts[0];
            setAcct(first.id); setPage(first.pages[0]?.id || '');
          }
        } catch { setMsg({ ok: false, text: 'Connection error. Please try again.' }); }
        setBusy('');
      })();
    }, fbConfigId ? { config_id: fbConfigId } : { scope: 'ads_management,ads_read' });
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    setUploading(true);
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, 5 - photos.length)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 8 * 1024 * 1024) { setMsg({ ok: false, text: 'Use JPG, PNG or WEBP photos under 8 MB.' }); continue; }
      try { const u = await uploadImage(f); if (u) out.push(u); } catch {}
    }
    setPhotos(p => [...p, ...out].slice(0, 5));
    setUploading(false);
  };

  const write = async () => {
    setBusy('draft'); setMsg(null);
    try {
      const body = { business_slug: slug, product_id: mode === 'product' ? pid : '', image_urls: images, prompt, lang };
      const r = await fetch(`${API}/draft`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d.success) setAd(d.ad); else setMsg({ ok: false, text: d.error || 'AI could not write the ad.' });
    } catch { setMsg({ ok: false, text: 'Connection error. Please try again.' }); }
    setBusy('');
  };

  const create = async () => {
    if (!ad || !account) return;
    setBusy('create'); setMsg(null);
    try {
      const body = { business_slug: slug, fb_token: token, ad_account_id: account.id, page_id: page, image_urls: images, link,
        primary_text: ad.primary_text, headline: ad.headline, description: ad.description, cta: ad.cta,
        daily_budget: Number(budget), days: parseInt(days, 10), location: ad.location, age_min: ad.age_min, age_max: ad.age_max };
      const r = await fetch(`${API}/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d.success) setMsg({ ok: true, url: d.manager_url, text: `✅ Ad created in your Facebook ad account — it is PAUSED, nothing is spent yet. Open Ads Manager, check it, and turn it on when you are ready.${d.note ? ' ' + d.note : ''}` });
      else setMsg({ ok: false, text: d.error || 'Facebook did not accept the ad.' });
    } catch { setMsg({ ok: false, text: 'Connection error. Please try again.' }); }
    setBusy('');
  };

  if (isDraft) return <div style={box}>Make your website live first — an ad needs a live shop to send people to.</div>;
  const setA = (k: keyof Ad, v: string | number) => setAd(a => (a ? { ...a, [k]: v } : a));
  const canCreate = !!ad && !!account && account.status === 1 && !!page && images.length > 0 && Number(budget) > 0 && !!ad.primary_text.trim() && !!ad.headline.trim();

  return (
    <div>
      <div style={box}>
        <h3 style={h3}>1. Connect your Facebook ad account</h3>
        {!accounts ? (
          <>
            <p style={{ color: '#5a6b85', fontSize: '0.82rem', margin: '0 0 10px' }}>The ad is made in YOUR ad account and paid by your card in Facebook. We never start it — you turn it on in Ads Manager.</p>
            <button type="button" style={btn('#1877f2')} disabled={busy === 'accounts'} onClick={connect}>{busy === 'accounts' ? 'Reading your ad accounts…' : 'Connect with Facebook'}</button>
          </>
        ) : (
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div><label style={lbl}>Ad account</label>
              <select style={inp} value={acct} onChange={e => { setAcct(e.target.value); const a = accounts.find(x => x.id === e.target.value); setPage(a?.pages[0]?.id || ''); }}>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.currency}){a.status !== 1 ? ' — not active' : ''}</option>)}
              </select></div>
            <div><label style={lbl}>Facebook Page (shown as the ad's sender)</label>
              <select style={inp} value={page} onChange={e => setPage(e.target.value)}>
                {(account?.pages || []).length ? account!.pages.map(p => <option key={p.id} value={p.id}>{p.name}</option>) : <option value="">No page can advertise from this account</option>}
              </select></div>
          </div>
        )}
      </div>

      <div style={box}>
        <h3 style={h3}>2. What do you want to advertise?</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {([['product', '🛍️ A product from my shop'], ['photos', '🖼️ My own photos']] as const).map(([k, t]) => (
            <button key={k} type="button" onClick={() => setMode(k)} style={{ ...btn(mode === k ? '#eef4ff' : '#fff', '#12284c'), border: mode === k ? '2px solid #2563eb' : '1px solid #dbe3f0' }}>{t}</button>
          ))}
        </div>
        {mode === 'product' ? (
          products.length ? (
            <select style={inp} value={pid} onChange={e => setPid(e.target.value)}>
              {products.map(p => <option key={p.product_id} value={p.product_id}>{p.title} — {Math.round(p.price)}</option>)}
            </select>
          ) : <p style={{ color: '#8794a8', fontSize: '0.82rem' }}>No products with photos yet. Add products first, or use your own photos.</p>
        ) : (
          <>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || photos.length >= 5} onChange={e => addPhotos(e.target.files)} />
            <div style={{ fontSize: '0.75rem', color: '#8794a8', marginTop: 4 }}>{uploading ? 'Uploading…' : '1 photo = normal ad, 2-5 photos = swipe (carousel) ad. Square photos look best.'}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {photos.map(u => (
                <div key={u} style={{ position: 'relative' }}>
                  <img src={u} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />
                  <button type="button" onClick={() => setPhotos(p => p.filter(x => x !== u))} style={{ position: 'absolute', top: 2, right: 2, border: 'none', borderRadius: 999, background: '#000a', color: '#fff', cursor: 'pointer', fontSize: 11 }}>✕</button>
                </div>
              ))}
            </div>
          </>
        )}
        <label style={lbl}>What should the ad say? (optional)</label>
        <textarea style={{ ...inp, minHeight: 60 }} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g. Eid offer, free delivery in Dhaka this week, for young women" />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          <select style={{ ...inp, width: 'auto' }} value={lang} onChange={e => setLang(e.target.value as 'bn' | 'en')}><option value="bn">বাংলা</option><option value="en">English</option></select>
          <button type="button" style={btn('#7c3aed')} disabled={busy === 'draft' || (!images.length && !prompt.trim())} onClick={write}>{busy === 'draft' ? 'AI is writing…' : ad ? '✨ Write again' : '✨ Write the ad with AI'}</button>
        </div>
      </div>

      {ad && (
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          <div style={box}>
            <h3 style={h3}>3. Check the ad</h3>
            <label style={lbl}>Main text</label>
            <textarea style={{ ...inp, minHeight: 100 }} value={ad.primary_text} onChange={e => setA('primary_text', e.target.value)} />
            <label style={lbl}>Headline</label>
            <input style={inp} value={ad.headline} onChange={e => setA('headline', e.target.value)} />
            <label style={lbl}>Description</label>
            <input style={inp} value={ad.description} onChange={e => setA('description', e.target.value)} />
            <label style={lbl}>Button</label>
            <select style={inp} value={ad.cta} onChange={e => setA('cta', e.target.value)}>{Object.entries(CTA_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <h3 style={{ ...h3, marginTop: 18 }}>4. Who sees it and budget</h3>
            <label style={lbl}>Where</label>
            <select style={inp} value={ad.location} onChange={e => setA('location', e.target.value)}><option value="dhaka">Dhaka city (25 km)</option><option value="bd">All of Bangladesh</option></select>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}><label style={lbl}>Age from</label><input style={inp} type="number" min={18} max={65} value={ad.age_min} onChange={e => setA('age_min', Number(e.target.value))} /></div>
              <div style={{ flex: 1 }}><label style={lbl}>Age to</label><input style={inp} type="number" min={18} max={65} value={ad.age_max} onChange={e => setA('age_max', Number(e.target.value))} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}><label style={lbl}>Budget per day {cur ? `(${cur})` : ''}</label><input style={inp} type="number" min={1} value={budget} onChange={e => setBudget(e.target.value)} placeholder={cur === 'BDT' ? '500' : '5'} /></div>
              <div style={{ flex: 1 }}><label style={lbl}>Days</label><input style={inp} type="number" min={1} max={30} value={days} onChange={e => setDays(e.target.value)} /></div>
            </div>
            {total > 0 && <div style={{ fontSize: '0.82rem', color: '#29405f', marginTop: 8 }}>Most it can spend: <b>{total.toLocaleString()} {cur}</b> — only after you turn it on.</div>}
          </div>
          <div style={box}>
            <h3 style={h3}>Preview</h3>
            <div style={{ border: '1px solid #e4eaf3', borderRadius: 10, overflow: 'hidden', fontSize: '0.85rem', color: '#1c1e21' }}>
              <div style={{ padding: 10, fontWeight: 700 }}>{account?.pages.find(p => p.id === page)?.name || 'Your Page'} <span style={{ fontWeight: 400, color: '#65676b', fontSize: '0.75rem' }}>· Sponsored</span></div>
              <div style={{ padding: '0 10px 10px', whiteSpace: 'pre-wrap' }}>{ad.primary_text}</div>
              <div style={{ display: 'flex', overflowX: 'auto', gap: 4 }}>
                {images.map(u => <img key={u} src={u} alt="" style={{ width: images.length > 1 ? '80%' : '100%', aspectRatio: '1', objectFit: 'cover', flex: '0 0 auto' }} />)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 10, background: '#f0f2f5' }}>
                <div><div style={{ fontSize: '0.7rem', color: '#65676b' }}>{link.replace(/^https?:\/\//, '').split('/')[0].toUpperCase()}</div><div style={{ fontWeight: 700 }}>{ad.headline}</div><div style={{ fontSize: '0.75rem', color: '#65676b' }}>{ad.description}</div></div>
                <span style={{ background: '#e4e6eb', borderRadius: 6, padding: '6px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>{CTA_LABEL[ad.cta]}</span>
              </div>
            </div>
            <button type="button" style={{ ...btn('#16a34a'), width: '100%', marginTop: 14 }} disabled={!canCreate || busy === 'create'} onClick={create}>
              {busy === 'create' ? 'Creating in Facebook…' : 'Create ad in Facebook (paused)'}
            </button>
            {!accounts && <div style={{ fontSize: '0.75rem', color: '#8794a8', marginTop: 6 }}>Connect Facebook first (step 1).</div>}
            <div style={{ fontSize: '0.75rem', color: '#8794a8', marginTop: 6 }}>Nothing is spent until you turn the ad on in Facebook Ads Manager.</div>
          </div>
        </div>
      )}

      {msg && (
        <div style={{ ...box, borderColor: msg.ok ? '#bbf7d0' : '#f5c2c0', background: msg.ok ? '#f0fdf4' : '#fff6f5', color: msg.ok ? '#15803d' : '#b42318', fontWeight: 600, fontSize: '0.86rem' }}>
          {msg.text} {msg.url && <a href={msg.url} target="_blank" rel="noreferrer" style={{ fontWeight: 800 }}>Open Ads Manager ↗</a>}
        </div>
      )}
    </div>
  );
}
