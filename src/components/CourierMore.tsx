// RedX + Paperfly: keys/pickup settings (owner) and the booking dialog (owner + staff). The server books with the shop owner's keys.
import { useEffect, useMemo, useState } from 'react';

const SETTINGS = 'https://n8n2.kingpurefood.com/webhook/automorai/courier-settings';
const BOOK = 'https://n8n2.kingpurefood.com/webhook/automorai/courier/book';
const AREAS = 'https://n8n2.kingpurefood.com/webhook/automorai/courier/redx/areas';

export type Pickup = { name: string; address: string; thana: string; district: string; phone: string };
const inp: React.CSSProperties = { padding: '9px 10px', border: '1px solid #dbe3f0', borderRadius: '8px', fontSize: '0.86rem', width: '100%', boxSizing: 'border-box' };

export function CourierMoreSettings({ redx, paperfly, pickup, authHeader, onSaved }: {
  redx: boolean; paperfly: boolean; pickup: Pickup; authHeader: () => Promise<Record<string, string>>; onSaved: () => void;
}) {
  const [token, setToken] = useState('');
  const [pf, setPf] = useState({ u: '', p: '', k: '' });
  const [pk, setPk] = useState<Pickup>(pickup);
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => setPk(pickup), [pickup.name, pickup.address, pickup.thana, pickup.district, pickup.phone]);
  const save = async (body: Record<string, string>) => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch(`${SETTINGS}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d && d.success) { setMsg('✅ Saved'); setToken(''); setPf({ u: '', p: '', k: '' }); onSaved(); } else setMsg('❌ Could not save');
    } catch { setMsg('❌ Could not save'); }
    setBusy(false);
  };
  const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label style={{ display: 'block', fontSize: '0.74rem', color: '#5e6d88', marginBottom: '8px' }}>{t}{children}</label>;
  return (
    <div className="amr-card amr-form" style={{ marginTop: '16px' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', color: '#12284c' }}>🚚 RedX &amp; Paperfly</h3>
      <p style={{ color: '#718096', fontSize: '0.78rem', margin: '0 0 12px' }}>Use your own merchant accounts. Keys are stored encrypted and never shown again. Then a "RedX" / "Paperfly" button appears on every order.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
        <div>
          <b style={{ color: '#12284c' }}>RedX</b> {redx && <span style={{ color: '#15803d', fontSize: '0.78rem', fontWeight: 700 }}>✓ connected</span>}
          <p style={{ color: '#718096', fontSize: '0.75rem', margin: '4px 0 8px' }}>RedX merchant panel → Developer / API → Generate token.</p>
          <L t={`API token${redx ? ' (leave blank to keep)' : ''}`}><input type="password" style={inp} value={token} onChange={e => setToken(e.target.value)} autoComplete="off" /></L>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={busy || !token.trim()} onClick={() => save({ redx_token: token.trim() })}>Save RedX</button>
            {redx && <button className="amr-btn" disabled={busy} onClick={() => { if (window.confirm('Disconnect RedX?')) save({ redx_token: '__clear__' }); }}>Disconnect</button>}
          </div>
        </div>
        <div>
          <b style={{ color: '#12284c' }}>Paperfly</b> {paperfly && <span style={{ color: '#15803d', fontSize: '0.78rem', fontWeight: 700 }}>✓ connected</span>}
          <p style={{ color: '#718096', fontSize: '0.75rem', margin: '4px 0 8px' }}>Paperfly gives you a username, password and API key (ask Paperfly support).</p>
          <L t="Username"><input style={inp} value={pf.u} onChange={e => setPf({ ...pf, u: e.target.value })} autoComplete="off" placeholder={paperfly ? 'saved — leave blank to keep' : ''} /></L>
          <L t="Password"><input type="password" style={inp} value={pf.p} onChange={e => setPf({ ...pf, p: e.target.value })} autoComplete="new-password" /></L>
          <L t="API key (paperflykey)"><input type="password" style={inp} value={pf.k} onChange={e => setPf({ ...pf, k: e.target.value })} autoComplete="off" /></L>
          <div style={{ fontWeight: 650, fontSize: '0.8rem', color: '#29405f', margin: '6px 0' }}>Pickup address (where Paperfly collects parcels)</div>
          <L t="Shop name"><input style={inp} value={pk.name} onChange={e => setPk({ ...pk, name: e.target.value })} /></L>
          <L t="Address"><input style={inp} value={pk.address} onChange={e => setPk({ ...pk, address: e.target.value })} /></L>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <L t="Thana"><input style={inp} value={pk.thana} onChange={e => setPk({ ...pk, thana: e.target.value })} placeholder="Mirpur" /></L>
            <L t="District"><input style={inp} value={pk.district} onChange={e => setPk({ ...pk, district: e.target.value })} placeholder="Dhaka" /></L>
          </div>
          <L t="Pickup phone"><input style={inp} value={pk.phone} onChange={e => setPk({ ...pk, phone: e.target.value })} placeholder="01XXXXXXXXX" /></L>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={busy || (!paperfly && (!pf.u || !pf.p || !pf.k))}
              onClick={() => save({ ...(pf.u ? { paperfly_username: pf.u.trim() } : {}), ...(pf.p ? { paperfly_password: pf.p } : {}), ...(pf.k ? { paperfly_key: pf.k.trim() } : {}),
                paperfly_pickup_name: pk.name, paperfly_pickup_address: pk.address, paperfly_pickup_thana: pk.thana, paperfly_pickup_district: pk.district, paperfly_pickup_phone: pk.phone })}>Save Paperfly</button>
            {paperfly && <button className="amr-btn" disabled={busy} onClick={() => { if (window.confirm('Disconnect Paperfly?')) save({ paperfly_username: '__clear__', paperfly_password: '__clear__', paperfly_key: '__clear__' }); }}>Disconnect</button>}
          </div>
        </div>
      </div>
      {msg && <div style={{ fontSize: '0.82rem', marginTop: '8px', color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</div>}
    </div>
  );
}

export interface BookOrder { id: string; customer_name: string; customer_phone: string; customer_address: string; cod: number; items: string }

export function CourierMoreBooking({ provider, order, slug, authHeader, onClose, onBooked }: {
  provider: 'redx' | 'paperfly'; order: BookOrder; slug: string; authHeader: () => Promise<Record<string, string>>; onClose: () => void; onBooked: (tracking: string) => void;
}) {
  const [areas, setAreas] = useState<{ id: number; name: string; post_code: string; district: string }[] | null>(null);
  const [areaErr, setAreaErr] = useState('');
  const [q, setQ] = useState(''); const [area, setArea] = useState<{ id: number; name: string } | null>(null);
  const [thana, setThana] = useState(''); const [district, setDistrict] = useState('Dhaka');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => {
    if (provider !== 'redx') return;
    (async () => {
      try { const r = await fetch(`${AREAS}?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() }); const d = await r.json();
        if (d && d.success) setAreas(d.areas); else { setAreas([]); setAreaErr((d && d.error) || 'Could not load RedX areas'); } }
      catch { setAreas([]); setAreaErr('Could not load RedX areas'); }
    })();
  }, [provider, slug]);
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return (areas || []).filter(a => !s || a.name.toLowerCase().includes(s) || String(a.post_code).includes(s) || a.district.toLowerCase().includes(s)).slice(0, 40); }, [areas, q]);
  const book = async () => {
    setBusy(true); setErr('');
    try {
      const r = await fetch(BOOK, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({
        provider, business_slug: slug, order_id: order.id, recipient_name: order.customer_name, recipient_phone: order.customer_phone, recipient_address: order.customer_address,
        cod_amount: order.cod, item_description: order.items.slice(0, 200),
        ...(provider === 'redx' ? { delivery_area_id: area?.id, delivery_area: area?.name } : { customer_thana: thana.trim(), customer_district: district.trim() }) }) });
      const d = await r.json();
      if (d && d.success) onBooked(d.tracking_code); else setErr((d && d.error) || 'Could not book');
    } catch { setErr('Could not reach the courier. Try again.'); }
    setBusy(false);
  };
  const ready = provider === 'redx' ? !!area : !!thana.trim() && !!district.trim();
  return (
    <div onClick={() => !busy && onClose()} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, padding: 20, width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#12284c' }}>🚚 Book with {provider === 'redx' ? 'RedX' : 'Paperfly'}</div>
        <div style={{ color: '#718096', fontSize: '0.8rem', margin: '4px 0 14px' }}>{order.customer_name} · {order.customer_phone} · COD ৳{order.cod}</div>
        {provider === 'redx' ? (<>
          <label style={{ fontSize: '0.76rem', color: '#5e6d88' }}>Delivery area (search name or post code)</label>
          <input style={{ ...inp, margin: '4px 0 8px' }} value={q} onChange={e => { setQ(e.target.value); setArea(null); }} placeholder="e.g. Mirpur, 1216" />
          {areas === null ? <div style={{ color: '#8794a8', fontSize: '0.82rem' }}>Loading RedX areas…</div> : areaErr ? <div style={{ color: '#b91c1c', fontSize: '0.82rem' }}>{areaErr}</div> : (
            <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #eef2f8', borderRadius: 8 }}>
              {shown.map(a => <div key={a.id} onClick={() => { setArea(a); setQ(a.name); }} style={{ padding: '7px 10px', cursor: 'pointer', fontSize: '0.84rem', background: area?.id === a.id ? '#eef4ff' : '#fff', borderBottom: '1px solid #f3f6fa' }}>{a.name} <span style={{ color: '#8794a8' }}>{a.post_code} {a.district}</span></div>)}
              {shown.length === 0 && <div style={{ padding: 10, color: '#8794a8', fontSize: '0.82rem' }}>No area found.</div>}
            </div>)}
        </>) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ fontSize: '0.76rem', color: '#5e6d88' }}>Customer thana<input style={inp} value={thana} onChange={e => setThana(e.target.value)} placeholder="Mirpur" /></label>
            <label style={{ fontSize: '0.76rem', color: '#5e6d88' }}>Customer district<input style={inp} value={district} onChange={e => setDistrict(e.target.value)} placeholder="Dhaka" /></label>
          </div>
        )}
        {err && <div style={{ color: '#b91c1c', fontSize: '0.82rem', marginTop: 10 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="amr-btn" style={{ flex: 1 }} disabled={busy} onClick={onClose}>Cancel</button>
          <button className="amr-btn amr-btn-primary" style={{ flex: 2, color: '#fff' }} disabled={busy || !ready} onClick={book}>{busy ? '⏳ Booking…' : 'Book parcel'}</button>
        </div>
      </div>
    </div>
  );
}
