import { riskText } from './fraud';
// Confirm Orders: call each new order before sending it to the courier. Tap to call, log what happened, get reminded to call again,
// see warning signs (same number twice, short address, earlier cancels, courier return history) and unfinished checkouts.
import { useEffect, useMemo, useState } from 'react';

const DESK = 'https://n8n2.kingpurefood.com/webhook/automorai/order-desk';

export interface DeskOrder {
  id: string; product_title: string; product_price: number; quantity: number; delivery_charge: number; discount?: number;
  customer_name: string; customer_phone: string; customer_address: string; status: string; created_at: string; payment_method: string;
  risk_flags?: string;
  source?: string; customer_reply?: string; call_attempts?: number; call_outcome?: string; call_next_at?: string;
  call_log?: { at: string; outcome: string; note?: string; by?: string }[];
  items?: { product_name: string; quantity: number; selected_size?: string; selected_color?: string }[];
}
type Risk = { risk?: string; returned?: number; total?: number } | undefined;
interface Cart { customer_name: string; customer_phone: string; cart_summary: string; cart_total: string; captured_at: string; reminded: boolean }

const OUT: Record<string, { t: string; c: string }> = {
  confirmed: { t: 'Confirmed', c: '#15803d' }, no_answer: { t: 'No answer', c: '#b45309' }, busy: { t: 'Busy', c: '#b45309' },
  call_later: { t: 'Call later', c: '#1d4ed8' }, wrong_number: { t: 'Wrong number', c: '#b91c1c' }, cancelled: { t: 'Cancelled', c: '#b91c1c' }, note: { t: 'Note', c: '#52647d' },
};
const total = (o: DeskOrder) => (Number(o.product_price) || 0) * (Number(o.quantity) || 1) - (Number(o.discount) || 0) + (Number(o.delivery_charge) || 0);
const ago = (iso: string) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); if (!(m >= 0)) return ''; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`; };
const when = (iso: string) => { try { return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };
const wa = (p: string) => 'https://wa.me/' + String(p || '').replace(/[^0-9]/g, '').replace(/^0/, '880');

export default function ConfirmOrders({ slug, orders, risk, onStatus, authHeader }: {
  slug: string; orders: DeskOrder[]; risk: Record<string, Risk>;
  onStatus: (id: string, status: string) => Promise<void> | void; authHeader: () => Promise<Record<string, string>>;
}) {
  const [view, setView] = useState<'due' | 'later' | 'incomplete' | 'team'>('due');
  const [local, setLocal] = useState<Record<string, Partial<DeskOrder>>>({});
  const [busy, setBusy] = useState('');
  const [carts, setCarts] = useState<Cart[] | null>(null);
  const [laterFor, setLaterFor] = useState('');
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (carts || !slug) return;
    (async () => {
      try { const r = await fetch(`${DESK}/incomplete?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() }); const d = await r.json(); setCarts(d && d.success ? d.carts : []); }
      catch { setCarts([]); }
    })();
  }, [carts, slug]);
  useEffect(() => { setCarts(null); setLocal({}); }, [slug]);

  const all = orders.map(o => ({ ...o, ...(local[o.id] || {}) }));
  const pending = all.filter(o => (o.status || '').toLowerCase() === 'pending');
  const now = Date.now();
  const due = pending.filter(o => !o.call_next_at || Date.parse(o.call_next_at) <= now).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const later = pending.filter(o => o.call_next_at && Date.parse(o.call_next_at) > now).sort((a, b) => Date.parse(a.call_next_at || '') - Date.parse(b.call_next_at || ''));
  const avg = useMemo(() => { const l = all.filter(o => o.status !== 'cancelled'); return l.length ? l.reduce((s, o) => s + total(o), 0) / l.length : 0; }, [orders]);
  // who did the calls (last 30 days) and how their confirmed orders ended (delivered vs returned/cancelled)
  const team = useMemo(() => {
    const since = Date.now() - 30 * 86400000;
    const m: Record<string, { calls: number; confirmed: number; cancelled: number; noAnswer: number; delivered: number; returned: number }> = {};
    const get = (k: string) => (m[k] = m[k] || { calls: 0, confirmed: 0, cancelled: 0, noAnswer: 0, delivered: 0, returned: 0 });
    all.forEach(o => {
      const log = (o.call_log || []).filter(x => x && x.outcome !== 'note' && Date.parse(x.at) >= since);
      log.forEach(x => { const r = get(x.by || 'unknown'); r.calls++; if (x.outcome === 'confirmed') r.confirmed++; else if (x.outcome === 'cancelled') r.cancelled++; else if (x.outcome === 'no_answer' || x.outcome === 'busy') r.noAnswer++; });
      const lastConf = [...log].reverse().find(x => x.outcome === 'confirmed');
      if (lastConf) { const st = (o.status || '').toLowerCase(); const r = get(lastConf.by || 'unknown'); if (st === 'delivered') r.delivered++; else if (st === 'cancelled') r.returned++; }
    });
    return Object.entries(m).sort((a, b) => b[1].calls - a[1].calls);
  }, [orders, local]);
  const today = new Date().toDateString();
  const confirmedToday = all.filter(o => (o.call_log || []).some(x => x.outcome === 'confirmed' && new Date(x.at).toDateString() === today)).length;

  // warning signs for one order (shown before you send the parcel)
  const flags = (o: DeskOrder) => {
    const f: { t: string; bad: boolean }[] = [];
    const ph = (o.customer_phone || '').trim();
    const same = all.filter(x => x.id !== o.id && (x.customer_phone || '').trim() === ph && x.status !== 'cancelled' && Math.abs(Date.parse(x.created_at) - Date.parse(o.created_at)) < 48 * 3600000);
    if (same.length) f.push({ t: `Same number ordered ${same.length + 1}× in 2 days`, bad: true });
    const cancels = all.filter(x => x.id !== o.id && (x.customer_phone || '').trim() === ph && x.status === 'cancelled').length;
    if (cancels) f.push({ t: `${cancels} earlier order(s) cancelled`, bad: true });
    if ((o.customer_address || '').replace(/\s+/g, ' ').trim().length < 15 && !o.customer_address?.startsWith('—')) f.push({ t: 'Very short address', bad: true });
    const r = risk[ph];
    if (r && (r.risk === 'high' || r.risk === 'medium')) f.push({ t: `Courier: ${r.returned}/${r.total} parcels returned`, bad: r.risk === 'high' });
    if (r && r.risk === 'good') f.push({ t: 'Courier: good delivery history', bad: false });
    if (avg > 0 && total(o) > avg * 3 && total(o) > 3000) f.push({ t: 'Much bigger than your usual order', bad: false });
    if (o.customer_reply === 'confirmed') f.push({ t: 'Customer confirmed on WhatsApp', bad: false });
    if (o.customer_reply === 'cancelled') f.push({ t: 'Customer cancelled on WhatsApp', bad: true });
    return f;
  };

  const log = async (o: DeskOrder, outcome: string, next_at?: string) => {
    setBusy(o.id + outcome);
    try {
      const r = await fetch(`${DESK}/call`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({ order_id: o.id, outcome, next_at }) });
      const d = await r.json();
      if (d && d.success) {
        setLocal(p => ({ ...p, [o.id]: { call_attempts: d.call_attempts, call_outcome: d.call_outcome, call_next_at: d.call_next_at, call_log: d.call_log } }));
        if (outcome === 'confirmed') { setLocal(p => ({ ...p, [o.id]: { ...(p[o.id] || {}), status: 'confirmed' } })); await onStatus(o.id, 'confirmed'); }
        if (outcome === 'cancelled' || outcome === 'wrong_number') { if (outcome === 'cancelled' || window.confirm('Wrong number — cancel this order too?')) { setLocal(p => ({ ...p, [o.id]: { ...(p[o.id] || {}), status: 'cancelled' } })); await onStatus(o.id, 'cancelled'); } }
      } else alert('Could not save. Please try again.');
    } catch { alert('Could not save. Check your internet.'); }
    setBusy(''); setLaterFor('');
  };

  const btn = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, border: 0, borderRadius: 9, padding: '9px 12px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' });
  const Card = (o: DeskOrder) => {
    const f = flags(o);
    const lines = o.items && o.items.length ? o.items.map(l => `${l.product_name}${[l.selected_size, l.selected_color].filter(Boolean).length ? ' (' + [l.selected_size, l.selected_color].filter(Boolean).join('/') + ')' : ''} × ${l.quantity}`).join(', ') : `${o.product_title} × ${o.quantity}`;
    return (
      <div key={o.id} className="amr-card" style={{ marginBottom: 12, borderLeft: f.some(x => x.bad) ? '4px solid #ef4444' : '4px solid #22c55e' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 800, color: '#12284c', fontSize: '1rem' }}>{o.customer_name || '—'} <span style={{ fontWeight: 500, color: '#8794a8', fontSize: '0.78rem' }}>· {o.id} · {ago(o.created_at)}</span></div>
            {riskText(o.risk_flags).map(t => <div key={t} style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b91c1c' }}>🚩 {t}</div>)}
            <div style={{ color: '#29405f', fontSize: '0.86rem', margin: '2px 0' }}>{lines}</div>
            <div style={{ color: '#718096', fontSize: '0.8rem' }}>{o.customer_address}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#2563eb' }}>৳{total(o).toLocaleString()}</div>
            <div style={{ fontSize: '0.72rem', color: '#8794a8' }}>{(o.payment_method || 'cod') === 'cod' ? 'Cash on delivery' : o.payment_method}</div>
          </div>
        </div>
        {f.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' }}>{f.map((x, i) => <span key={i} style={{ fontSize: '0.72rem', fontWeight: 700, borderRadius: 999, padding: '3px 9px', background: x.bad ? '#fee2e2' : '#dcfce7', color: x.bad ? '#b91c1c' : '#166534' }}>{x.bad ? '⚠ ' : '✓ '}{x.t}</span>)}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '8px 0' }}>
          <a href={`tel:${o.customer_phone}`} style={{ ...btn('#2563eb', '#fff'), textDecoration: 'none', fontSize: '0.95rem' }}>📞 {o.customer_phone}</a>
          <a href={wa(o.customer_phone)} target="_blank" rel="noopener noreferrer" style={{ ...btn('#dcfce7', '#15803d'), textDecoration: 'none' }}>💬 WhatsApp</a>
          {(o.call_attempts || 0) > 0 && <span style={{ fontSize: '0.76rem', color: '#52647d' }}>Called {o.call_attempts}× · last: <b style={{ color: (OUT[o.call_outcome || ''] || OUT.note).c }}>{(OUT[o.call_outcome || ''] || OUT.note).t}</b></span>}
          {o.call_next_at && Date.parse(o.call_next_at) > now && <span style={{ fontSize: '0.76rem', color: '#1d4ed8' }}>⏰ call again {when(o.call_next_at)}</span>}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button style={btn('#16a34a', '#fff')} disabled={!!busy} onClick={() => log(o, 'confirmed')}>✅ Confirmed</button>
          <button style={btn('#fef3c7', '#92400e')} disabled={!!busy} onClick={() => log(o, 'no_answer')}>📵 No answer</button>
          <button style={btn('#fef3c7', '#92400e')} disabled={!!busy} onClick={() => log(o, 'busy')}>🔁 Busy</button>
          <button style={btn('#e0ecff', '#1d4ed8')} disabled={!!busy} onClick={() => setLaterFor(laterFor === o.id ? '' : o.id)}>⏰ Call later</button>
          <button style={btn('#fee2e2', '#b91c1c')} disabled={!!busy} onClick={() => log(o, 'wrong_number')}>✖ Wrong number</button>
          <button style={btn('#fee2e2', '#b91c1c')} disabled={!!busy} onClick={() => { if (window.confirm('Cancel this order? Stock goes back.')) log(o, 'cancelled'); }}>❌ Cancel</button>
          {busy.startsWith(o.id) && <span style={{ fontSize: '0.78rem', color: '#52647d', alignSelf: 'center' }}>Saving…</span>}
        </div>
        {laterFor === o.id && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {[['In 1 hour', 1], ['In 3 hours', 3], ['Tomorrow 10 AM', -1]].map(([t, h]) => (
              <button key={String(t)} style={btn('#eef4ff', '#1d4ed8')} onClick={() => {
                let d: Date; if (h === -1) { const x = new Date(Date.now() + 6 * 3600000); x.setUTCDate(x.getUTCDate() + 1); x.setUTCHours(4, 0, 0, 0); d = x; } else d = new Date(Date.now() + Number(h) * 3600000);
                log(o, 'call_later', d.toISOString());
              }}>{t}</button>))}
          </div>
        )}
        {(o.call_log || []).length > 0 && (
          <details style={{ marginTop: 8 }}><summary style={{ fontSize: '0.76rem', color: '#52647d', cursor: 'pointer' }}>Call history ({(o.call_log || []).length})</summary>
            {(o.call_log || []).slice().reverse().map((x, i) => <div key={i} style={{ fontSize: '0.76rem', color: '#52647d', padding: '2px 0' }}>{when(x.at)} — <b style={{ color: (OUT[x.outcome] || OUT.note).c }}>{(OUT[x.outcome] || OUT.note).t}</b>{x.by ? ` · ${x.by}` : ''}</div>)}
          </details>
        )}
      </div>
    );
  };

  const tabBtn = (k: typeof view, t: string, n?: number) => (
    <button onClick={() => setView(k)} style={{ padding: '8px 14px', borderRadius: 999, border: view === k ? '2px solid #2563eb' : '1px solid #dbe3f0', background: view === k ? '#eef4ff' : '#fff', color: '#12284c', fontWeight: 700, cursor: 'pointer' }}>{t}{n !== undefined ? ` (${n})` : ''}</button>
  );
  return (
    <div style={{ padding: '32px 24px', maxWidth: '900px', margin: '0 auto' }}>
      <div className="amr-eyebrow">Stop fake orders</div>
      <h2 style={{ color: '#12284c', margin: '2px 0 4px', fontSize: '1.5rem', letterSpacing: '-0.4px' }}>Confirm Orders</h2>
      <p className="amr-sub" style={{ margin: '0 0 14px' }}>Call every new order before you send it. Red marks show warning signs. "No answer" brings the order back in 2 hours.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px,1fr))', gap: 10, marginBottom: 14 }}>
        <div className="amr-card"><div style={{ color: '#718096', fontSize: '0.75rem', fontWeight: 600 }}>Waiting to confirm</div><div className="amr-stat-num" style={{ fontSize: '1.4rem' }}>{pending.length}</div></div>
        <div className="amr-card"><div style={{ color: '#718096', fontSize: '0.75rem', fontWeight: 600 }}>Call now</div><div className="amr-stat-num" style={{ fontSize: '1.4rem', color: due.length ? '#b45309' : '#10264b' }}>{due.length}</div></div>
        <div className="amr-card"><div style={{ color: '#718096', fontSize: '0.75rem', fontWeight: 600 }}>Confirmed today</div><div className="amr-stat-num" style={{ fontSize: '1.4rem', color: '#15803d' }}>{confirmedToday}</div></div>
        <div className="amr-card"><div style={{ color: '#718096', fontSize: '0.75rem', fontWeight: 600 }}>Unfinished checkouts</div><div className="amr-stat-num" style={{ fontSize: '1.4rem' }}>{carts ? carts.length : '…'}</div></div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {tabBtn('due', 'Call now', due.length)}{tabBtn('later', 'Call later', later.length)}{tabBtn('incomplete', 'Unfinished checkouts', carts ? carts.length : undefined)}{tabBtn('team', 'Team results')}
      </div>
      {view === 'due' && (due.length ? due.map(Card) : <div className="amr-card" style={{ color: '#8794a8' }}>🎉 Nothing to call right now.</div>)}
      {view === 'later' && (later.length ? later.map(Card) : <div className="amr-card" style={{ color: '#8794a8' }}>No calls scheduled.</div>)}
      {view === 'team' && (team.length === 0
        ? <div className="amr-card" style={{ color: '#8794a8' }}>No calls logged in the last 30 days. Every "Confirmed / No answer / Cancelled" you or your staff tap here is counted.</div>
        : (<div className="amr-card" style={{ overflowX: 'auto' }}>
          <p style={{ color: '#52647d', fontSize: '0.8rem', margin: '0 0 10px' }}>Last 30 days. "Delivered" and "Returned" = what happened later to the orders this person confirmed — a high return rate means the calls are not checking enough.</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', minWidth: 520 }}>
            <thead><tr style={{ color: '#718096', textAlign: 'left' }}>{['Person', 'Calls', 'Confirmed', 'Cancelled', 'No answer', 'Delivered', 'Returned', 'Delivery rate'].map(h => <th key={h} style={{ padding: '6px 8px', borderBottom: '1px solid #e6ebf3', fontWeight: 700 }}>{h}</th>)}</tr></thead>
            <tbody>{team.map(([who, r]) => {
              const done = r.delivered + r.returned; const rate = done ? Math.round(r.delivered / done * 100) : null;
              return (<tr key={who} style={{ borderBottom: '1px solid #f0f3f8' }}>
                <td style={{ padding: '7px 8px', color: '#12284c', fontWeight: 650, wordBreak: 'break-all' }}>{who === 'unknown' ? '(before tracking)' : who}</td>
                <td style={{ padding: '7px 8px' }}>{r.calls}</td><td style={{ padding: '7px 8px', color: '#15803d' }}>{r.confirmed}</td>
                <td style={{ padding: '7px 8px', color: '#b91c1c' }}>{r.cancelled}</td><td style={{ padding: '7px 8px', color: '#b45309' }}>{r.noAnswer}</td>
                <td style={{ padding: '7px 8px' }}>{r.delivered}</td><td style={{ padding: '7px 8px' }}>{r.returned}</td>
                <td style={{ padding: '7px 8px', fontWeight: 700, color: rate === null ? '#8794a8' : rate >= 80 ? '#15803d' : rate >= 60 ? '#b45309' : '#b91c1c' }}>{rate === null ? '—' : rate + '%'}</td>
              </tr>);
            })}</tbody>
          </table>
        </div>))}
      {view === 'incomplete' && (
        carts === null ? <div className="amr-card" style={{ color: '#8794a8' }}>Loading…</div> : carts.length === 0 ? <div className="amr-card" style={{ color: '#8794a8' }}>No unfinished checkouts in the last 7 days.</div> : (
          <div>
            <p style={{ color: '#52647d', fontSize: '0.82rem', margin: '0 0 10px' }}>These people typed their number at checkout but did not finish. A friendly call often turns them into an order — create it with "+ Create Order" on Overview.</p>
            {carts.map((c, i) => (
              <div key={i} className="amr-card" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <div><b style={{ color: '#12284c' }}>{c.customer_name || 'No name'}</b> <span style={{ color: '#8794a8', fontSize: '0.78rem' }}>· {ago(c.captured_at)}{c.reminded ? ' · reminder sent' : ''}</span>
                    <div style={{ color: '#29405f', fontSize: '0.85rem' }}>{c.cart_summary}</div></div>
                  <b style={{ color: '#2563eb' }}>{c.cart_total}</b>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <a href={`tel:${c.customer_phone}`} style={{ ...btn('#2563eb', '#fff'), textDecoration: 'none' }}>📞 {c.customer_phone}</a>
                  <a href={wa(c.customer_phone)} target="_blank" rel="noopener noreferrer" style={{ ...btn('#dcfce7', '#15803d'), textDecoration: 'none' }}>💬 WhatsApp</a>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
