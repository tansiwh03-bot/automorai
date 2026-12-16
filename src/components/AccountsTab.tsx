// Accounts (হিসাব-নিকাশ): real profit per order (buying price saved at order time), expenses, courier money and plain-language advice.
import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

const API = 'https://n8n2.kingpurefood.com/webhook/automorai/accounts';

export interface AccOrder {
  id: string; product_title: string; product_price: number; quantity: number; delivery_charge: number; status: string; created_at: string;
  payment_method: string; discount?: number; unit_cost?: number | null; source?: string;
  items?: { product_id?: string; product_name: string; price?: number; cost?: number; quantity: number }[];
}
export interface AccProduct { product_id?: string; title: string; price: number; stock: number }
interface Expense { expense_id?: string; date: string; category: string; amount: number; note: string; repeat_monthly: boolean }
interface CodRow { order_id: string; tracking_code: string; cod_amount: number; courier_status: string; paid: boolean; paid_at: string; received_cod: number; fee_est: number; booked_at: string }
interface CodData { connected: boolean; rows?: CodRow[]; summary?: { booked: number; paid: number; received: number; fees_est: number; waiting_amount: number; waiting_count: number; payments_checked: number } }

const CATS = ['Facebook ads', 'Product purchase', 'Packaging', 'Courier / delivery', 'Salary', 'Rent', 'Internet & phone', 'Other'];
const tk = (n: number) => '৳' + Math.round(n).toLocaleString('en-IN');
const ym = (d: string) => String(d || '').slice(0, 7);
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

type Period = 'this' | 'last' | '30' | '90' | 'all';
function range(p: Period): [string, string] {
  const t = today(); const d = new Date(t + 'T00:00:00Z');
  if (p === 'this') return [t.slice(0, 8) + '01', t];
  if (p === 'last') { const a = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)); const b = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]; }
  if (p === '30' || p === '90') { const a = new Date(d.getTime() - (Number(p) - 1) * 86400000); return [a.toISOString().slice(0, 10), t]; }
  return ['2000-01-01', t];
}
const dayOf = (o: AccOrder) => { try { return new Date(new Date(o.created_at).getTime() + 6 * 3600000).toISOString().slice(0, 10); } catch { return ''; } };

// money of one order: product sales (after discount), buying cost, delivery charge collected
function orderMoney(o: AccOrder, costs: Record<string, number>, titleCost: Record<string, number>) {
  const disc = Number(o.discount) || 0;
  let sales = 0, cost = 0, missing = false;
  const lines = (o.items && o.items.length) ? o.items : [{ product_id: '', product_name: o.product_title, price: o.product_price, quantity: Number(o.quantity) || 1, cost: o.unit_cost ?? undefined }];
  for (const l of lines) {
    const q = Number(l.quantity) || 1;
    sales += (Number(l.price) || 0) * q;
    let c = l.cost !== undefined && l.cost !== null && Number(l.cost) > 0 ? Number(l.cost) : (l.product_id && costs[l.product_id]) || titleCost[(l.product_name || '').split(' — ')[0].trim().toLowerCase()] || 0;
    if (!(c > 0)) missing = true; else cost += c * q;
  }
  if (!(o.items && o.items.length)) sales = (Number(o.product_price) || 0) * (Number(o.quantity) || 1);
  return { sales: sales - disc, cost, delivery: Number(o.delivery_charge) || 0, missing };
}
// expenses that fall in [a, b]: one-off by date; "every month" ones once per month from their start month
function expensesIn(list: Expense[], a: string, b: string) {
  let sum = 0; const byCat: Record<string, number> = {};
  for (const e of list) {
    let n = 0;
    if (e.repeat_monthly) {
      const start = ym(e.date) > ym(a) ? ym(e.date) : ym(a);
      const [y1, m1] = start.split('-').map(Number), [y2, m2] = ym(b).split('-').map(Number);
      n = Math.max(0, (y2 - y1) * 12 + (m2 - m1) + 1);
    } else if (e.date >= a && e.date <= b) n = 1;
    if (n) { sum += e.amount * n; byCat[e.category] = (byCat[e.category] || 0) + e.amount * n; }
  }
  return { sum, byCat };
}

export default function AccountsTab({ slug, orders, products, authHeader, goToProducts }: {
  slug: string; orders: AccOrder[]; products: AccProduct[]; authHeader: () => Promise<Record<string, string>>; goToProducts: () => void;
}) {
  const [period, setPeriod] = useState<Period>('this');
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [noCost, setNoCost] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [load, setLoad] = useState<'loading' | 'ok' | 'error'>('loading');
  const [form, setForm] = useState<Expense>({ date: today(), category: 'Facebook ads', amount: 0, note: '', repeat_monthly: false });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [cod, setCod] = useState<CodData | null>(null);
  const [codLoading, setCodLoading] = useState(false);

  const reload = async () => {
    try {
      const r = await fetch(`${API}?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() });
      const d = await r.json();
      if (d && d.success) { setCosts(d.costs || {}); setNoCost(d.products_without_cost || 0); setExpenses(d.expenses || []); setLoad('ok'); } else setLoad('error');
    } catch { setLoad('error'); }
  };
  useEffect(() => { if (slug) { setLoad('loading'); reload(); setCod(null); } }, [slug]);

  const titleCost = useMemo(() => { const m: Record<string, number> = {}; products.forEach(p => { if (p.product_id && costs[p.product_id]) m[p.title.trim().toLowerCase()] = costs[p.product_id]; }); return m; }, [products, costs]);
  const [a, b] = range(period);
  const live = orders.filter(o => (o.status || '').toLowerCase() !== 'cancelled');
  const inP = live.filter(o => { const d = dayOf(o); return d >= a && d <= b; });
  const cancelledInP = orders.filter(o => (o.status || '').toLowerCase() === 'cancelled' && dayOf(o) >= a && dayOf(o) <= b).length;

  const calc = useMemo(() => {
    let sales = 0, cost = 0, delivery = 0, missing = 0, delivered = 0, pipeline = 0, prepaid = 0;
    const byProd: Record<string, { units: number; sales: number; cost: number; missing: boolean }> = {};
    for (const o of inP) {
      const m = orderMoney(o, costs, titleCost);
      sales += m.sales; cost += m.cost; delivery += m.delivery; if (m.missing) missing++;
      if ((o.status || '').toLowerCase() === 'delivered') delivered += m.sales + m.delivery; else pipeline += m.sales + m.delivery;
      if ((o.payment_method || 'cod') !== 'cod') prepaid++;
      const lines = (o.items && o.items.length) ? o.items : [{ product_id: '', product_name: o.product_title.split(' — ')[0], price: o.product_price, quantity: Number(o.quantity) || 1, cost: o.unit_cost ?? undefined }];
      for (const l of lines) {
        const k = l.product_name || 'Unknown'; const q = Number(l.quantity) || 1;
        const c = l.cost && Number(l.cost) > 0 ? Number(l.cost) : (l.product_id && costs[l.product_id]) || titleCost[k.trim().toLowerCase()] || 0;
        byProd[k] = byProd[k] || { units: 0, sales: 0, cost: 0, missing: false };
        byProd[k].units += q; byProd[k].sales += (Number(l.price) || 0) * q; byProd[k].cost += c * q; if (!c) byProd[k].missing = true;
      }
    }
    const ex = expensesIn(expenses, a, b);
    const gross = sales - cost;
    return { sales, cost, delivery, missing, delivered, pipeline, prepaid, gross, expenses: ex.sum, byCat: ex.byCat, net: gross - ex.sum, byProd };
  }, [inP, costs, titleCost, expenses, a, b]);

  // last 6 months chart
  const months = useMemo(() => {
    const out: { m: string; Sales: number; Profit: number; Expenses: number }[] = [];
    const t = new Date(today() + 'T00:00:00Z');
    for (let i = 5; i >= 0; i--) {
      const s = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - i, 1)), e = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - i + 1, 0));
      const sa = s.toISOString().slice(0, 10), sb = e.toISOString().slice(0, 10);
      let sales = 0, cost = 0;
      for (const o of live) { const d = dayOf(o); if (d >= sa && d <= sb) { const m = orderMoney(o, costs, titleCost); sales += m.sales; cost += m.cost; } }
      const ex = expensesIn(expenses, sa, sb).sum;
      out.push({ m: s.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), Sales: Math.round(sales), Profit: Math.round(sales - cost - ex), Expenses: Math.round(ex) });
    }
    return out;
  }, [live, costs, titleCost, expenses]);

  // plain-language advice from the numbers
  const tips = useMemo(() => {
    const t: { tone: 'bad' | 'warn' | 'good' | 'info'; text: string; action?: { label: string; on: () => void } }[] = [];
    if (noCost > 0) t.push({ tone: 'warn', text: `${noCost} product(s) have no buying price, so their profit is not counted. Add it once — every new order then shows the exact profit.`, action: { label: 'Add buying prices', on: goToProducts } });
    const below = products.filter(p => p.product_id && costs[p.product_id] && costs[p.product_id] >= p.price);
    if (below.length) t.push({ tone: 'bad', text: `You lose money on ${below.map(p => p.title).slice(0, 3).join(', ')}${below.length > 3 ? '…' : ''}: the selling price is not above the buying price.` });
    if (calc.sales > 0 && calc.cost > 0 && calc.missing === 0) {
      const mg = (calc.gross / calc.sales) * 100;
      if (mg < 15) t.push({ tone: 'warn', text: `Your profit margin is only ${mg.toFixed(0)}%. Small price rises or a minimum order for free delivery can help.` });
      else t.push({ tone: 'good', text: `Your profit margin is ${mg.toFixed(0)}% on product sales.` });
    }
    const ads = Object.entries(calc.byCat).filter(([k]) => /ad|boost|facebook/i.test(k)).reduce((s, [, v]) => s + v, 0);
    if (ads > 0 && calc.gross > 0) {
      const r = ads / calc.gross;
      t.push({ tone: r > 0.5 ? 'bad' : r > 0.3 ? 'warn' : 'good', text: `Ads took ${(r * 100).toFixed(0)}% of your gross profit (${tk(ads)} of ${tk(calc.gross)}).${r > 0.3 ? ' Try catalog/retargeting ads (Facebook Pixel tab) — they usually cost less per sale.' : ''}` });
    }
    const all = inP.length + cancelledInP;
    if (all >= 5 && cancelledInP / all > 0.2) t.push({ tone: 'warn', text: `${Math.round((cancelledInP / all) * 100)}% of orders were cancelled. Customers now get a WhatsApp "Confirm / Cancel" message — call the ones who don't confirm before sending, or ask an advance delivery charge for risky numbers.` });
    if (cod && cod.connected && cod.summary && cod.summary.waiting_amount > 0) t.push({ tone: 'info', text: `${tk(cod.summary.waiting_amount)} for ${cod.summary.waiting_count} delivered parcel(s) has not been paid out by Steadfast yet.` });
    const best = Object.entries(calc.byProd).filter(([, v]) => !v.missing).sort((x, y) => (y[1].sales - y[1].cost) - (x[1].sales - x[1].cost))[0];
    if (best && best[1].sales - best[1].cost > 0) t.push({ tone: 'good', text: `Most profitable: ${best[0]} (${tk(best[1].sales - best[1].cost)} profit). Share its link or put it first on your website.` });
    if (inP.length >= 5 && calc.prepaid / inP.length < 0.1) t.push({ tone: 'info', text: 'Almost all orders are Cash on Delivery. A small discount for bKash/Nagad advance payment (coupon) lowers returns.' });
    return t;
  }, [noCost, products, costs, calc, inP, cancelledInP, cod, goToProducts]);

  const saveExpense = async (e: Expense) => {
    setSaving(true); setMsg('');
    try {
      const r = await fetch(`${API}/expense`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({ ...e, business_slug: slug }) });
      const d = await r.json();
      if (d && d.success) { setMsg(e.expense_id ? '' : '✅ Saved'); setForm({ date: today(), category: form.category, amount: 0, note: '', repeat_monthly: false }); await reload(); }
      else setMsg('❌ ' + ((d && d.error) || 'Could not save'));
    } catch { setMsg('❌ Could not save'); }
    setSaving(false);
  };
  const checkCod = async () => {
    setCodLoading(true);
    try { const r = await fetch(`${API}/cod?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() }); setCod(await r.json()); }
    catch { setCod({ connected: false }); }
    setCodLoading(false);
  };

  const Card = ({ l, v, s, c }: { l: string; v: string; s?: string; c?: string }) => (
    <div className="amr-card"><div style={{ color: '#718096', fontSize: '0.76rem', fontWeight: 600 }}>{l}</div><div className="amr-stat-num" style={{ fontSize: '1.35rem', color: c || '#10264b' }}>{v}</div>{s && <div style={{ fontSize: '0.7rem', color: '#8794a8' }}>{s}</div>}</div>
  );
  const toneC = { bad: ['#fee2e2', '#b91c1c'], warn: ['#fef3c7', '#92400e'], good: ['#dcfce7', '#166534'], info: ['#e0ecff', '#1e40af'] } as const;
  const inp: React.CSSProperties = { padding: '9px', border: '1px solid #dbe3f0', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box', width: '100%' };

  return (
    <div style={{ padding: '32px 24px', maxWidth: '1100px', margin: '0 auto' }}>
      <div className="amr-eyebrow">Money</div>
      <h2 style={{ color: '#12284c', margin: '2px 0 4px', fontSize: '1.5rem', letterSpacing: '-0.4px' }}>Accounts</h2>
      <p className="amr-sub" style={{ margin: '0 0 14px' }}>Your real profit: sales minus buying price, discounts and expenses. Cancelled orders are not counted.</p>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {([['this', 'This month'], ['last', 'Last month'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']] as [Period, string][]).map(([k, t]) => (
          <button key={k} onClick={() => setPeriod(k)} style={{ padding: '7px 13px', borderRadius: '999px', border: period === k ? '2px solid #2563eb' : '1px solid #dbe3f0', background: period === k ? '#eef4ff' : '#fff', color: '#12284c', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>{t}</button>
        ))}
      </div>
      {load === 'loading' && <div className="amr-card" style={{ color: '#718096', marginBottom: '14px' }}>⏳ Loading buying prices and expenses…</div>}
      {load === 'error' && <div className="amr-card" style={{ color: '#b91c1c', marginBottom: '14px' }}>Could not load buying prices / expenses. <button className="amr-btn" onClick={reload}>Try again</button></div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px,1fr))', gap: '12px', marginBottom: '14px' }}>
        <Card l="Sales (after discounts)" v={tk(calc.sales)} s={`${inP.length} orders`} />
        <Card l="Buying cost" v={tk(calc.cost)} s={calc.missing ? `${calc.missing} order(s) without buying price` : 'all orders have a price'} />
        <Card l="Gross profit" v={tk(calc.gross)} c={calc.gross >= 0 ? '#15803d' : '#b91c1c'} s={calc.missing ? 'too high: some buying prices missing' : calc.sales ? `${((calc.gross / calc.sales) * 100).toFixed(0)}% margin` : ''} />
        <Card l="Expenses" v={tk(calc.expenses)} s="ads, salary, rent…" />
        <Card l="Net profit" v={tk(calc.net)} c={calc.net >= 0 ? '#15803d' : '#b91c1c'} s="gross profit − expenses" />
        <Card l="Delivered (money earned)" v={tk(calc.delivered)} s={`On the way: ${tk(calc.pipeline)}`} />
        {(() => { const ads = Object.entries(calc.byCat).filter(([k]) => /ad|boost|facebook/i.test(k)).reduce((x, [, v]) => x + v, 0);
          const delivered = inP.filter(o => (o.status || '').toLowerCase() === 'delivered').length;
          return ads > 0 ? <Card l="Ad cost per delivered order" v={delivered ? tk(ads / delivered) : '—'} s={`${tk(ads)} ads ÷ ${delivered} delivered`} /> : null; })()}
      </div>

      {tips.length > 0 && (
        <div className="amr-card" style={{ marginBottom: '14px' }}>
          <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: '#12284c' }}>💡 What your numbers say</h3>
          {tips.map((t, i) => (
            <div key={i} style={{ background: toneC[t.tone][0], color: toneC[t.tone][1], borderRadius: '10px', padding: '9px 12px', marginBottom: '8px', fontSize: '0.86rem', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ flex: '1 1 260px' }}>{t.text}</span>
              {t.action && <button className="amr-btn" onClick={t.action.on}>{t.action.label}</button>}
            </div>
          ))}
        </div>
      )}

      <div className="amr-card" style={{ marginBottom: '14px' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: '#12284c' }}>Last 6 months</h3>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer>
            <BarChart data={months}><CartesianGrid strokeDasharray="3 3" stroke="#eef2f8" /><XAxis dataKey="m" fontSize={12} /><YAxis fontSize={11} width={56} /><Tooltip formatter={(v: number) => tk(v)} /><Legend />
              <Bar dataKey="Sales" fill="#93b4f5" radius={[4, 4, 0, 0]} /><Bar dataKey="Expenses" fill="#fbbf77" radius={[4, 4, 0, 0]} /><Bar dataKey="Profit" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="amr-card" style={{ marginBottom: '14px', overflowX: 'auto' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: '#12284c' }}>Profit by product</h3>
        {Object.keys(calc.byProd).length === 0 ? <div style={{ color: '#8794a8', fontSize: '0.85rem' }}>No sales in this period.</div> : (
          <table className="amr-table" style={{ minWidth: '520px' }}>
            <thead><tr><th>Product</th><th>Sold</th><th>Sales</th><th>Cost</th><th>Profit</th></tr></thead>
            <tbody>{Object.entries(calc.byProd).sort((x, y) => (y[1].sales - y[1].cost) - (x[1].sales - x[1].cost)).map(([k, v]) => (
              <tr key={k}><td>{k}</td><td>{v.units}</td><td>{tk(v.sales)}</td><td>{v.missing ? <span style={{ color: '#b45309' }}>no price</span> : tk(v.cost)}</td>
                <td style={{ fontWeight: 700, color: v.missing ? '#8794a8' : v.sales - v.cost >= 0 ? '#15803d' : '#b91c1c' }}>{v.missing ? '—' : tk(v.sales - v.cost)}</td></tr>))}
            </tbody>
          </table>
        )}
      </div>

      <div className="amr-card" style={{ marginBottom: '14px' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: '#12284c' }}>Expenses</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px', alignItems: 'end' }}>
          <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Date<input type="date" style={inp} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
          <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Type<select style={inp} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Amount ৳<input type="number" min={0} style={inp} value={form.amount || ''} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} /></label>
          <label style={{ fontSize: '0.72rem', color: '#5e6d88' }}>Note<input style={inp} value={form.note} maxLength={300} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="optional" /></label>
          <label style={{ fontSize: '0.78rem', color: '#29405f', display: 'flex', gap: '6px', alignItems: 'center' }}><input type="checkbox" checked={form.repeat_monthly} onChange={e => setForm({ ...form, repeat_monthly: e.target.checked })} />Every month</label>
          <button className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={saving || !(form.amount > 0)} onClick={() => saveExpense(form)}>{saving ? 'Saving…' : '+ Add expense'}</button>
        </div>
        {msg && <div style={{ fontSize: '0.8rem', marginTop: '6px', color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</div>}
        {Object.keys(calc.byCat).length > 0 && <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '12px 0 4px' }}>{Object.entries(calc.byCat).sort((x, y) => y[1] - x[1]).map(([k, v]) => <span key={k} style={{ background: '#f1f5fb', borderRadius: '999px', padding: '4px 10px', fontSize: '0.76rem', color: '#29405f' }}>{k}: <b>{tk(v)}</b></span>)}</div>}
        <div style={{ marginTop: '10px' }}>
          {expenses.length === 0 ? <div style={{ color: '#8794a8', fontSize: '0.85rem' }}>No expenses yet. Add your ad spend, packaging, salary and rent to see your real profit.</div> :
            expenses.slice(0, 30).map(e => (
              <div key={e.expense_id} style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid #eef2f8', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                <span style={{ color: '#8794a8', width: '86px' }}>{e.date}</span><span style={{ fontWeight: 650, color: '#17243b' }}>{e.category}</span>
                {e.repeat_monthly && <span style={{ fontSize: '0.7rem', background: '#e0ecff', color: '#1e40af', borderRadius: '6px', padding: '1px 6px' }}>every month</span>}
                <span style={{ color: '#718096', flex: 1 }}>{e.note}</span><b>{tk(e.amount)}</b>
                <button onClick={() => { if (window.confirm('Delete this expense?')) saveExpense({ ...e, deleted: true } as Expense & { deleted: boolean }); }} style={{ border: 0, background: 'none', color: '#b91c1c', cursor: 'pointer', fontSize: '0.78rem' }}>Delete</button>
              </div>))}
        </div>
      </div>

      <div className="amr-card">
        <h3 style={{ margin: '0 0 6px', fontSize: '1rem', color: '#12284c' }}>🚚 Money with the courier (Steadfast)</h3>
        <p style={{ color: '#718096', fontSize: '0.8rem', margin: '0 0 10px' }}>Checks Steadfast's payouts of the last 120 days against the parcels you booked from Automorai: which COD money you received and which is still with the courier.</p>
        <button className="amr-btn" disabled={codLoading} onClick={checkCod}>{codLoading ? 'Checking Steadfast…' : cod ? 'Check again' : 'Check courier money'}</button>
        {cod && !cod.connected && <div style={{ marginTop: '10px', color: '#8794a8', fontSize: '0.85rem' }}>Steadfast is not connected. Add your API keys in Courier &amp; Delivery.</div>}
        {cod && cod.connected && cod.summary && (<>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: '10px', margin: '12px 0' }}>
            <Card l="Parcels booked" v={String(cod.summary.booked)} s={`${cod.summary.paid} paid out`} />
            <Card l="COD received" v={tk(cod.summary.received)} c="#15803d" />
            <Card l="Courier charges (approx.)" v={tk(cod.summary.fees_est)} s="from Steadfast payouts" />
            <Card l="Still with courier" v={tk(cod.summary.waiting_amount)} c={cod.summary.waiting_amount ? '#b45309' : '#10264b'} s={`${cod.summary.waiting_count} delivered, not paid yet`} />
          </div>
          {(cod.rows || []).length === 0 ? <div style={{ color: '#8794a8', fontSize: '0.85rem' }}>No parcels booked from Automorai yet.</div> : (
            <div style={{ overflowX: 'auto' }}><table className="amr-table" style={{ minWidth: '560px' }}>
              <thead><tr><th>Order</th><th>Tracking</th><th>COD</th><th>Courier status</th><th>Paid to you</th></tr></thead>
              <tbody>{(cod.rows || []).map(r => (
                <tr key={r.order_id}><td>{r.order_id}</td><td>{r.tracking_code}</td><td>{tk(r.cod_amount)}</td><td>{r.courier_status || '—'}</td>
                  <td style={{ color: r.paid ? '#15803d' : '#b45309', fontWeight: 600 }}>{r.paid ? `✓ ${tk(r.received_cod)} · ${String(r.paid_at).slice(0, 10)}` : 'not yet'}</td></tr>))}</tbody>
            </table></div>
          )}
        </>)}
      </div>
    </div>
  );
}
