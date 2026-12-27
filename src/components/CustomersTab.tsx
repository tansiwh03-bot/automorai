import React, { useEffect, useState } from 'react';

interface Line { product_name: string; quantity: number; selected_size?: string; selected_color?: string; }
export interface CustomerOrder {
  id: string; product_title: string; product_price: number; quantity: number; status: string; created_at: string;
  customer_name: string; customer_phone: string; customer_address: string;
  delivery_charge: number; discount?: number; items?: Line[]; owner_note?: string;
}
export interface Risk { found: boolean; delivered: number; returned: number; total: number; return_rate: number; risk: string;
  courier?: { pathao?: { status: string; rating?: string }; steadfast?: { status: string; numbers?: Record<string, number> } };
}
// live answers from the merchant's own courier accounts, shown as they come
const liveText = (r?: Risk) => {
  const out: string[] = [];
  const pa = r?.courier?.pathao, sf = r?.courier?.steadfast;
  if (pa?.status === 'ok' && pa.rating) out.push('Pathao rating: ' + pa.rating.replace(/_/g, ' '));
  if (sf?.status === 'ok' && sf.numbers) out.push('Steadfast: ' + Object.entries(sf.numbers).map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(', '));
  return out.join(' · ');
};

interface Props {
  orders: CustomerOrder[];
  risk: Record<string, Risk>;
  checkRisk: (phone: string) => void;
  openOrder: (id: string) => void;
}

// one customer = one mobile number, however it was typed (+880…, 880…, spaces, Bangla digits)
export const phoneKey = (p?: string) => {
  const d = String(p || '').replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x09e6)).replace(/\D/g, '').replace(/^(00)?88(?=0)/, '');
  return d.length === 10 && d.startsWith('1') ? '0' + d : d;
};
const goods = (o: CustomerOrder) => (Number(o.product_price) || 0) * (Number(o.quantity) || 1) - (Number(o.discount) || 0);
const status = (o: CustomerOrder) => (o.status || 'pending').toLowerCase();
const fd = (d: string) => { const t = new Date(d); return isNaN(t.getTime()) ? '—' : t.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }); };
const initials = (n: string) => (n.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();
const muted: React.CSSProperties = { color: '#718096', fontSize: '0.78rem', fontWeight: 600 };

const Stat = ({ l, v }: { l: string; v: string }) => (
  <div className="amr-card"><div style={muted}>{l}</div><div className="amr-stat-num" style={{ fontSize: '1.5rem' }}>{v}</div></div>
);

const riskText = (r?: Risk) => {
  if (!r) return { t: 'not checked yet', c: '#718096' };
  if (!r.found) return { t: 'no delivery history for this number', c: '#718096' };
  const c = r.risk === 'high' ? '#b91c1c' : r.risk === 'medium' ? '#a16207' : r.risk === 'good' ? '#15803d' : '#718096';
  return { t: `${r.delivered} delivered, ${r.returned} returned (${r.return_rate}% return)`, c };
};

export default function CustomersTab({ orders, risk, checkRisk, openOrder }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');

  const map: Record<string, { key: string; name: string; phone: string; list: CustomerOrder[] }> = {};
  [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).forEach(o => {
    const key = phoneKey(o.customer_phone) || (o.customer_name || '').trim();
    if (!key) return;
    if (!map[key]) map[key] = { key, name: o.customer_name || '—', phone: o.customer_phone || '', list: [] };
    map[key].list.push(o);
  });
  const all = Object.values(map).map(c => ({
    ...c,
    spent: c.list.filter(o => status(o) !== 'cancelled').reduce((s, o) => s + goods(o), 0),
    last: c.list[0].created_at,
  })).sort((a, b) => b.spent - a.spent);

  const q = query.trim().toLowerCase();
  const qPhone = /^[+\d\s\-০-৯]+$/.test(q) ? phoneKey(q) : '';
  const shown = !q ? all : all.filter(c => (qPhone && c.key.includes(qPhone)) || c.list.some(o => (o.customer_name || '').toLowerCase().includes(q)));

  // a full number (typed or clicked) opens that customer
  const fullTyped = /^01\d{9}$/.test(qPhone) ? qPhone : '';
  const openKey = fullTyped || selected;
  const cust = all.find(c => c.key === openKey);
  const mobile = /^01[3-9]\d{8}$/.test(openKey) ? openKey : '';
  useEffect(() => { if (mobile) checkRisk(mobile); }, [mobile]); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (s: string) => cust ? cust.list.filter(o => status(o) === s).length : 0;
  const rk = riskText(risk[mobile]);
  const btn = (bg: string): React.CSSProperties => ({ padding: '8px 16px', borderRadius: '9px', background: bg, color: '#fff', fontSize: '0.85rem', fontWeight: 700, textDecoration: 'none' });

  return (
    <>
      <input value={query} onChange={e => { setQuery(e.target.value); setSelected(''); }} placeholder="Search by phone number or name…"
        className="amr-input" inputMode="search" style={{ maxWidth: '360px', marginBottom: '16px' }} />

      {(cust || mobile) && (
        <div className="amr-card" style={{ marginBottom: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontWeight: 800, color: '#12284c', fontSize: '1.15rem' }}>{cust ? cust.name : 'New number'}</div>
              <div style={{ color: '#213b5e' }}>{cust ? cust.phone : mobile}</div>
              {cust?.list[0].customer_address && <div style={{ ...muted, marginTop: '2px' }}>{cust.list[0].customer_address}</div>}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {mobile && <a href={`tel:${mobile}`} style={btn('#2563eb')}>📞 Call</a>}
              {mobile && <a href={`https://wa.me/88${mobile}`} target="_blank" rel="noopener noreferrer" style={btn('#16a34a')}>💬 WhatsApp</a>}
              {!fullTyped && <button onClick={() => setSelected('')} style={{ ...btn('#94a3b8'), border: 0, cursor: 'pointer' }}>Close</button>}
            </div>
          </div>
          {mobile && <div style={{ marginTop: '12px', fontSize: '0.85rem', fontWeight: 700, color: rk.c }}>Courier risk: {rk.t}</div>}
          {mobile && liveText(risk[mobile]) && <div style={{ ...muted, marginTop: '2px' }}>{liveText(risk[mobile])}</div>}
          {!cust ? <div style={{ ...muted, marginTop: '12px' }}>No order from this number in your shop.</div> : (
            <>
              <div style={{ ...muted, margin: '6px 0 12px' }}>
                {cust.list.length} orders · {count('delivered')} delivered · {count('cancelled')} cancelled · ৳{cust.spent.toLocaleString()} spent
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="amr-table" style={{ width: '100%', fontSize: '0.82rem' }}>
                  <thead><tr><th>Date</th><th>Products</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {cust.list.map(o => (
                      <tr key={o.id} onClick={() => openOrder(o.id)} style={{ cursor: 'pointer' }} title="Open this order">
                        <td>{fd(o.created_at)}</td>
                        <td>
                          {o.items?.length ? o.items.map(i => `${i.product_name} × ${i.quantity}`).join(', ') : `${o.product_title} × ${o.quantity || 1}`}
                          {o.owner_note && <div style={muted}>Note: {o.owner_note}</div>}
                        </td>
                        <td>৳{(goods(o) + (Number(o.delivery_charge) || 0)).toLocaleString()}</td>
                        <td>{status(o)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px,1fr))', gap: '16px', marginBottom: '18px' }}>
        <Stat l="Total Customers" v={String(all.length)} />
        <Stat l="Repeat Customers" v={String(all.filter(c => c.list.length > 1).length)} />
        <Stat l="Avg. Spend" v={`৳${(all.length ? Math.round(all.reduce((s, c) => s + c.spent, 0) / all.length) : 0).toLocaleString()}`} />
      </div>
      <div className="amr-card" style={{ overflowX: 'auto' }}>
        {shown.length === 0 ? <div style={{ padding: '24px', textAlign: 'center', color: '#8794a8', fontSize: '0.88rem' }}>{all.length ? 'No customer matches this search.' : 'No customers yet. They appear here after your first order.'}</div> : (
          <table className="amr-table" style={{ minWidth: '560px' }}>
            <thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Total Spent</th><th>Last Order</th></tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.key} onClick={() => { setQuery(''); setSelected(c.key); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ cursor: 'pointer' }}>
                  <td><span style={{ display: 'flex', alignItems: 'center', gap: '9px', fontWeight: 650, color: '#213b5e' }}><span style={{ width: '28px', height: '28px', borderRadius: '9px', background: '#e7f1ff', color: '#2563eb', display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 800, flex: 'none' }}>{initials(c.name)}</span>{c.name}</span></td>
                  <td>{c.phone || '—'}</td>
                  <td>{c.list.length}{c.list.length > 1 && <span className="amr-pill processing" style={{ marginLeft: '6px' }}>repeat</span>}</td>
                  <td><b>৳{c.spent.toLocaleString()}</b></td>
                  <td>{fd(c.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
