// Parcels on the road: how long each one has been with the courier, and a record of calls to the customer or rider.
import { useState } from 'react';

const CALL_API = 'https://n8n2.kingpurefood.com/webhook/automorai/order-desk/call';
type Log = { at: string; outcome: string; note?: string; by?: string; target?: string; result?: string; rider_name?: string; rider_phone?: string };
type Order = { id: string; customer_name: string; customer_phone: string; customer_address: string; status: string; created_at: string; call_log?: Log[] };
type Booking = { tracking_code: string; courier_status: string; created_at: string; provider?: string };
const RESULTS: Record<string, string> = { connected: 'Talked', no_answer: 'No answer', off: 'Phone off', will_receive: 'Will receive', refused: 'Refuses', rider_retry: 'Rider will go again' };
const when = (d: string) => { try { return new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return d; } };

export default function ParcelsTab({ orders, bookings, authHeader, onStatus }: {
  orders: Order[]; bookings: Record<string, Booking>; authHeader: () => Promise<Record<string, string>>; onStatus: (id: string, status: string) => void;
}) {
  const [min, setMin] = useState(0);
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ id: string; target: 'customer' | 'rider'; result: string; note: string; rider_name: string; rider_phone: string } | null>(null);
  const [local, setLocal] = useState<Record<string, Log[]>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = orders.filter(o => o.status === 'shipped').map(o => {
    const b = bookings[o.id];
    const since = Date.parse(b?.created_at || '') || Date.parse(o.created_at);
    const log = local[o.id] || o.call_log || [];
    const rider = [...log].reverse().find(x => x.rider_phone);
    return { o, b, log, rider, age: Math.max(0, Math.floor((Date.now() - since) / 86400000)) };
  }).sort((a, b) => b.age - a.age);
  const shown = rows.filter(r => r.age >= min && (!q || `${r.o.id} ${r.o.customer_name} ${r.o.customer_phone} ${r.b?.tracking_code || ''}`.toLowerCase().includes(q.toLowerCase())));
  const open = (id: string, target: 'customer' | 'rider', rider?: Log) => { setMsg(''); setForm({ id, target, result: 'connected', note: '', rider_name: rider?.rider_name || '', rider_phone: rider?.rider_phone || '' }); };
  const save = async () => {
    if (!form) return;
    setBusy(true); setMsg('');
    try {
      const r = await fetch(CALL_API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({ order_id: form.id, outcome: 'note', target: form.target, result: form.result, note: form.note, rider_name: form.rider_name, rider_phone: form.rider_phone }) });
      const d = await r.json();
      if (!d?.success) throw new Error();
      setLocal(p => ({ ...p, [form.id]: d.call_log })); setForm(null);
    } catch { setMsg('❌ Could not save the call.'); }
    setBusy(false);
  };
  const btn: React.CSSProperties = { border: '1px solid #dbe3f0', background: '#f6f9ff', color: '#1d4ed8', borderRadius: 9, padding: '7px 11px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'none' };
  const inp: React.CSSProperties = { padding: '8px', border: '1px solid #dbe3f0', borderRadius: 8, fontSize: '0.83rem', width: '100%', boxSizing: 'border-box' };
  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto' }}>
      <div className="amr-eyebrow">Courier follow-up</div>
      <h2 style={{ color: '#12284c', margin: '2px 0', fontSize: '1.5rem' }}>Parcels on the road</h2>
      <p className="amr-sub" style={{ margin: '0 0 14px' }}>Orders marked "Shipped". A parcel 3 days or older turns red — call the customer or the rider before it comes back.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[0, 3, 5].map(n => <button key={n} style={{ ...btn, ...(min === n ? { background: '#2563eb', color: '#fff' } : {}) }} onClick={() => setMin(n)}>{n ? `${n}+ days` : 'All'} ({rows.filter(r => r.age >= n).length})</button>)}
        <input style={{ ...inp, maxWidth: 260 }} placeholder="Search name, phone, tracking…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {!shown.length && <div className="amr-card" style={{ color: '#8794a8' }}>No parcels here.</div>}
      {shown.map(({ o, b, log, rider, age }) => (
        <div key={o.id} className="amr-card" style={{ marginBottom: 10, borderLeft: `4px solid ${age >= 3 ? '#dc2626' : '#cbd5e1'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, color: '#12284c' }}>{o.customer_name || '—'} <span style={{ fontWeight: 500, color: '#8794a8', fontSize: '0.76rem' }}>· {o.id}</span></div>
              <div style={{ fontSize: '0.8rem', color: '#52647d' }}>{o.customer_phone} · {o.customer_address}</div>
              <div style={{ fontSize: '0.78rem', color: '#52647d' }}>{b ? `${b.provider || 'steadfast'} · ${b.tracking_code} · ${b.courier_status || 'booked'}` : 'Not booked from here'}</div>
              {rider && <div style={{ fontSize: '0.78rem', color: '#12284c' }}>Rider: {rider.rider_name || ''} {rider.rider_phone}</div>}
            </div>
            <div style={{ fontWeight: 800, color: age >= 3 ? '#dc2626' : '#52647d' }}>{age} day{age === 1 ? '' : 's'}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <a style={btn} href={`tel:${o.customer_phone}`} onClick={() => open(o.id, 'customer', rider)}>📞 Customer</a>
            {rider?.rider_phone && <a style={btn} href={`tel:${rider.rider_phone}`} onClick={() => open(o.id, 'rider', rider)}>🛵 Call rider</a>}
            <button style={btn} onClick={() => open(o.id, 'rider', rider)}>📝 Rider note</button>
            <button style={btn} onClick={() => onStatus(o.id, 'delivered')}>✓ Delivered</button>
            <button style={{ ...btn, color: '#b91c1c' }} onClick={() => { if (window.confirm('Mark this parcel as returned? The order will be cancelled and stock added back.')) onStatus(o.id, 'cancelled'); }}>↩ Returned</button>
          </div>
          {form?.id === o.id && (
            <div style={{ marginTop: 10, padding: 10, background: '#f6f8fc', borderRadius: 10, display: 'grid', gap: 8 }}>
              <div style={{ fontWeight: 700, color: '#12284c', fontSize: '0.84rem' }}>Record call — {form.target}</div>
              <select style={inp} value={form.result} onChange={e => setForm({ ...form, result: e.target.value })}>{Object.entries(RESULTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              {form.target === 'rider' && <>
                <input style={inp} placeholder="Rider name" value={form.rider_name} onChange={e => setForm({ ...form, rider_name: e.target.value })} />
                <input style={inp} placeholder="Rider phone" inputMode="tel" value={form.rider_phone} onChange={e => setForm({ ...form, rider_phone: e.target.value })} />
              </>}
              <input style={inp} placeholder="What was said?" maxLength={200} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
              <div style={{ display: 'flex', gap: 8 }}><button style={{ ...btn, background: '#2563eb', color: '#fff' }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button><button style={btn} onClick={() => setForm(null)}>Cancel</button></div>
              {msg && <div style={{ color: '#b91c1c', fontSize: '0.8rem' }}>{msg}</div>}
            </div>
          )}
          {log.filter(x => x.target).slice(-3).reverse().map((x, i) => <div key={i} style={{ fontSize: '0.75rem', color: '#52647d', marginTop: 4 }}>{when(x.at)} — <b>{x.target}</b>: {RESULTS[x.result || ''] || x.result}{x.note ? ` · ${x.note}` : ''}{x.by ? ` · ${x.by}` : ''}</div>)}
        </div>
      ))}
    </div>
  );
}
