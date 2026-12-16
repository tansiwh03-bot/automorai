// Coupon codes for the shop (Eid, 11.11, VIP …). The website asks the server to check a code; the server also re-checks it on every order.
import { useEffect, useState } from 'react';

const API = 'https://n8n2.kingpurefood.com/webhook/automorai/website-settings';
type Coupon = { code: string; type: 'percent' | 'amount'; value: number; min_order: number; max_uses?: number; used?: number; expires: string; active: boolean };

export default function CouponsCard({ slug, settings, ready, authHeader }: {
  slug: string; settings: Record<string, unknown>; ready: boolean; authHeader: () => Promise<Record<string, string>>;
}) {
  const [list, setList] = useState<Coupon[]>([]);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!slug) return;
    let off = false;
    setState('loading');
    (async () => {
      try {
        const r = await fetch(`${API}/coupons?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() });
        const d = await r.json();
        if (off) return;
        if (d && d.success) { setList(d.coupons || []); setState('ok'); } else setState('error');
      } catch { if (!off) setState('error'); }
    })();
    return () => { off = true; };
  }, [slug]);
  const upd = (i: number, k: keyof Coupon, v: unknown) => setList(prev => prev.map((c, j) => j === i ? { ...c, [k]: v } : c));
  const save = async () => {
    if (!ready) { setMsg('Settings are still loading — try again in a moment.'); return; }
    const bad = list.find(c => !c.code.trim() || !(Number(c.value) > 0));
    if (bad) { setMsg('Every coupon needs a code and a discount above 0.'); return; }
    setSaving(true); setMsg('');
    try {
      const r = await fetch(`${API}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({ ...settings, business_slug: slug, coupons: list }) });
      const d = await r.json();
      setMsg(d && d.success ? '✅ Coupons saved. Customers can use them now.' : '❌ Could not save.');
    } catch { setMsg('❌ Could not save. Check your internet and try again.'); }
    setSaving(false);
  };
  const inp: React.CSSProperties = { padding: '8px', border: '1px solid #dbe3f0', borderRadius: '8px', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box' };
  return (
    <div className="amr-card amr-form" style={{ marginBottom: '16px' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', color: '#12284c' }}>🎟️ Coupon codes</h3>
      <p style={{ color: '#718096', fontSize: '0.78rem', margin: '0 0 12px' }}>Give a discount with a code (e.g. EID10 = 10% off, FREE100 = ৳100 off). A "Coupon code" box appears at checkout on your website while at least one coupon is active. Codes are not shown publicly.</p>
      {state === 'loading' && <div style={{ color: '#8794a8' }}>Loading coupons…</div>}
      {state === 'error' && <div style={{ color: '#b91c1c' }}>Could not load coupons. Refresh the page and try again.</div>}
      {state === 'ok' && (<>
        {list.length === 0 && <div style={{ color: '#8794a8', fontSize: '0.85rem', marginBottom: '10px' }}>No coupons yet.</div>}
        {list.map((c, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px', alignItems: 'end', padding: '10px 0', borderBottom: '1px solid #eef2f8' }}>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Code<input style={inp} value={c.code} maxLength={20} onChange={e => upd(i, 'code', e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} placeholder="EID10" /></label>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Type<select style={inp} value={c.type} onChange={e => upd(i, 'type', e.target.value)}><option value="percent">% off</option><option value="amount">৳ off</option></select></label>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>{c.type === 'percent' ? 'Percent (max 90)' : 'Taka'}<input style={inp} type="number" min={1} value={c.value || ''} onChange={e => upd(i, 'value', Number(e.target.value))} /></label>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Min. order ৳<input style={inp} type="number" min={0} value={c.min_order || ''} onChange={e => upd(i, 'min_order', Number(e.target.value))} placeholder="0" /></label>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Max uses (0 = no limit)<input style={inp} type="number" min={0} value={c.max_uses || ''} onChange={e => upd(i, 'max_uses', Number(e.target.value))} placeholder="0" />{(c.used || 0) > 0 && <span style={{ display: 'block', color: c.max_uses && (c.used || 0) >= c.max_uses ? '#b91c1c' : '#15803d', fontWeight: 600 }}>Used {c.used}{c.max_uses ? ' / ' + c.max_uses : ''}</span>}</label>
            <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Ends on (optional)<input style={inp} type="date" value={c.expires || ''} onChange={e => upd(i, 'expires', e.target.value)} /></label>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <label style={{ fontSize: '0.78rem', color: '#29405f', display: 'flex', gap: '4px', alignItems: 'center' }}><input type="checkbox" checked={c.active} onChange={e => upd(i, 'active', e.target.checked)} />On</label>
              <button type="button" onClick={() => setList(prev => prev.filter((_, j) => j !== i))} style={{ border: '1px solid #f3c4c4', background: '#fff5f5', color: '#b91c1c', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', fontWeight: 700 }}>Delete</button>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px', alignItems: 'center' }}>
          <button type="button" className="amr-btn" onClick={() => setList(prev => [...prev, { code: '', type: 'percent', value: 10, min_order: 0, expires: '', active: true }])}>+ Add coupon</button>
          <button type="button" className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save coupons'}</button>
          {msg && <span style={{ fontSize: '0.82rem', fontWeight: 600, color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</span>}
        </div>
      </>)}
    </div>
  );
}
