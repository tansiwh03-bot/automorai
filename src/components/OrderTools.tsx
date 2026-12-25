// Order tools: detail drawer (items, customer, note), printable invoices and packing slips.
// Printing opens a plain HTML window and calls print() — works on phone and desktop, no library needed.
import { useEffect, useState } from 'react';
import { riskText } from './fraud';

export interface ToolOrderItem { product_name: string; price?: number; quantity: number; selected_size?: string; selected_color?: string; }
export interface ToolOrder {
  id: string; product_title: string; product_price: number; quantity: number;
  selected_size: string; selected_color: string;
  customer_name: string; customer_phone: string; customer_email: string; customer_address: string;
  payment_method: string; transaction_id: string; status: string;
  delivery_location: string; delivery_charge: number; created_at: string;
  source?: string; items?: ToolOrderItem[]; owner_note?: string; customer_reply?: string; booking_date?: string; booking_time?: string; discount?: number; coupon_code?: string;
  risk_flags?: string; advance_amount?: number; advance_method?: string;
}
export interface ShopInfo { name: string; url: string; }

const PAY: Record<string, string> = { cod: 'Cash on Delivery', bkash: 'bKash', nagad: 'Nagad', bank: 'Bank Transfer' };
const SRC: Record<string, string> = { website: 'Website', manual: 'Manual', woocommerce: 'WooCommerce', chat: 'Website chat', whatsapp: 'WhatsApp', messenger: 'Messenger' };

export const lines = (o: ToolOrder): ToolOrderItem[] => (o.items && o.items.length)
  ? o.items
  : [{ product_name: o.product_title, price: o.product_price, quantity: Number(o.quantity) || 1, selected_size: o.selected_size, selected_color: o.selected_color }];
export const subtotal = (o: ToolOrder) => (Number(o.product_price) || 0) * (Number(o.quantity) || 1);
export const total = (o: ToolOrder) => subtotal(o) - (Number(o.discount) || 0) + (Number(o.delivery_charge) || 0);
export const codDue = (o: ToolOrder) => ((o.payment_method || 'cod') === 'cod' ? Math.max(0, total(o) - (Number(o.advance_amount) || 0)) : 0);
const tk = (n: number) => '৳' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');
const fdate = (d: string) => { try { return new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return d || ''; } };
const variant = (l: ToolOrderItem) => [l.selected_size, l.selected_color].filter(Boolean).join(' / ');
const esc = (s: unknown) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const shortId = (id: string) => String(id || '');

function invoiceHtml(o: ToolOrder, shop: ShopInfo) {
  const ls = lines(o);
  const multi = !!(o.items && o.items.length);
  const rows = ls.map(l => {
    const unit = multi ? Number(l.price) || 0 : Number(o.product_price) || 0;
    return `<tr><td>${esc(l.product_name)}${variant(l) ? `<div class="v">${esc(variant(l))}</div>` : ''}</td><td class="r">${l.quantity}</td><td class="r">${tk(unit)}</td><td class="r">${tk(unit * (Number(l.quantity) || 1))}</td></tr>`;
  }).join('');
  const paid = (o.payment_method || 'cod') !== 'cod';
  return `<section class="page">
  <div class="head"><div><div class="shop">${esc(shop.name)}</div>${shop.url ? `<div class="muted">${esc(shop.url.replace(/^https?:\/\//, ''))}</div>` : ''}</div>
  <div class="r"><div class="title">INVOICE</div><div class="muted">${esc(shortId(o.id))}</div><div class="muted">${esc(fdate(o.created_at))}</div></div></div>
  <div class="box"><div class="lbl">Bill to</div><b>${esc(o.customer_name)}</b><div>${esc(o.customer_phone)}</div>${o.customer_email ? `<div>${esc(o.customer_email)}</div>` : ''}<div>${esc(o.customer_address)}</div>
  <div class="muted">${o.booking_date ? 'Booking: ' + esc(o.booking_date) + ' ' + esc(o.booking_time || '') : o.delivery_location === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka'}</div></div>
  <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="sum"><tr><td>Subtotal</td><td class="r">${tk(subtotal(o))}</td></tr>${Number(o.discount) > 0 ? `<tr><td>Discount${o.coupon_code ? ' (' + esc(o.coupon_code) + ')' : ''}</td><td class="r">-${tk(Number(o.discount))}</td></tr>` : ''}<tr><td>Delivery</td><td class="r">${tk(o.delivery_charge)}</td></tr>
  <tr class="t"><td>Total</td><td class="r">${tk(total(o))}</td></tr>
  <tr><td>Payment</td><td class="r">${esc(PAY[o.payment_method] || o.payment_method || 'Cash on Delivery')}${o.transaction_id ? ` (TrxID ${esc(o.transaction_id)})` : ''}</td></tr>
  ${!paid && Number(o.advance_amount) > 0 ? `<tr><td>Advance paid</td><td class="r">-${tk(Number(o.advance_amount))}</td></tr>` : ''}
  <tr class="t"><td>${paid ? 'Amount due' : 'Collect on delivery'}</td><td class="r">${tk(codDue(o))}</td></tr></table>
  <div class="foot">Thank you for shopping with ${esc(shop.name)}!</div></section>`;
}

function slipHtml(o: ToolOrder, shop: ShopInfo) {
  const ls = lines(o);
  return `<section class="slip">
  <div class="head"><div class="shop">${esc(shop.name)}</div><div class="r muted">${esc(shortId(o.id))}</div></div>
  <div class="to"><div class="lbl">Deliver to</div><div class="big">${esc(o.customer_name)}</div><div class="big">${esc(o.customer_phone)}</div><div>${esc(o.customer_address)}</div>
  <div class="muted">${o.delivery_location === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka'}</div></div>
  <div class="cod">${codDue(o) > 0 ? `COLLECT ${tk(codDue(o))}` : 'PAID — collect ৳0'}</div>
  <ul>${ls.map(l => `<li>☐ ${esc(l.product_name)}${variant(l) ? ` (${esc(variant(l))})` : ''} × <b>${l.quantity}</b></li>`).join('')}</ul>
  ${o.owner_note ? `<div class="note">Note: ${esc(o.owner_note)}</div>` : ''}</section>`;
}

export function printOrderDocs(orders: ToolOrder[], kind: 'invoice' | 'slip', shop: ShopInfo) {
  if (!orders.length) return;
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow pop-ups for automorai.com to print.'); return; }
  const css = `*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0}
  .page{padding:28px 32px;page-break-after:always;max-width:780px;margin:0 auto}.page:last-child{page-break-after:auto}
  .head{display:flex;justify-content:space-between;gap:16px;margin-bottom:18px}.shop{font-size:22px;font-weight:800}.title{font-size:22px;font-weight:800;letter-spacing:2px}
  .muted{color:#666;font-size:12px}.r{text-align:right}.box{border:1px solid #ddd;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:14px;line-height:1.5}
  .lbl{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:4px}
  table{width:100%;border-collapse:collapse;font-size:14px}th{background:#f3f4f6;text-align:left;padding:8px}td{padding:8px;border-bottom:1px solid #eee;vertical-align:top}
  .v{font-size:12px;color:#666}.sum{width:320px;margin:14px 0 0 auto}.sum .t td{font-weight:800;font-size:15px;border-top:2px solid #111}
  .foot{margin-top:28px;text-align:center;color:#555;font-size:13px}
  .slip{border:2px dashed #999;border-radius:10px;padding:16px;margin:10px auto;max-width:520px;page-break-inside:avoid}
  .slip .to{margin:8px 0 12px;line-height:1.5}.slip .big{font-size:20px;font-weight:800}.cod{font-size:22px;font-weight:900;border:3px solid #111;text-align:center;padding:8px;margin:10px 0}
  .slip ul{margin:8px 0;padding-left:4px;list-style:none;font-size:15px;line-height:1.7}.note{font-size:13px;background:#fff7d6;padding:6px 8px;border-radius:6px}
  @media print{.noprint{display:none}}`;
  const body = orders.map(o => kind === 'invoice' ? invoiceHtml(o, shop) : slipHtml(o, shop)).join('');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${kind === 'invoice' ? 'Invoices' : 'Packing slips'} — ${esc(shop.name)}</title><style>${css}</style></head>
  <body><div class="noprint" style="padding:10px;text-align:center;background:#eef4ff"><button onclick="window.print()" style="padding:10px 22px;font-size:15px;font-weight:700;background:#2563eb;color:#fff;border:0;border-radius:8px">🖨️ Print</button></div>${body}
  <script>setTimeout(function(){window.print()},400)</script></body></html>`);
  w.document.close();
}

export type OrderChat = { platform: string; name?: string; messages: { role: string; message: string; timestamp: string }[] };
const CHAT_LABEL: Record<string, string> = { messenger: 'Messenger', whatsapp: 'WhatsApp', storefront: 'Website chat', website: 'Website chat', facebook: 'Facebook' };

export function OrderDrawer({ order, shop, onClose, onStatus, onSaveNote, courier, actions, chat, onOpenInbox, onBlock }: {
  onBlock?: () => void;
  order: ToolOrder; shop: ShopInfo; onClose: () => void; actions?: React.ReactNode;
  chat?: OrderChat | null; onOpenInbox?: () => void;
  onStatus: (id: string, status: string) => void;
  onSaveNote: (id: string, note: string) => Promise<boolean>;
  courier?: { tracking_code: string; courier_status: string } | null;
}) {
  const [note, setNote] = useState(order.owner_note || '');
  const [saving, setSaving] = useState<'' | 'saving' | 'saved' | 'error'>('');
  useEffect(() => { setNote(order.owner_note || ''); setSaving(''); }, [order.id, order.owner_note]);
  const ls = lines(order);
  const multi = !!(order.items && order.items.length);
  const phone88 = String(order.customer_phone || '').replace(/[^0-9]/g, '').replace(/^0/, '880');
  const row = (k: string, v: React.ReactNode) => (<div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px solid #eef1f6', fontSize: '0.86rem' }}><span style={{ color: '#718096' }}>{k}</span><span style={{ textAlign: 'right', color: '#17243b', fontWeight: 600 }}>{v}</span></div>);
  const btn: React.CSSProperties = { border: '1px solid #dbe3f0', background: '#f6f9ff', color: '#1d4ed8', borderRadius: 9, padding: '8px 12px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1100, display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 460, height: '100%', overflowY: 'auto', background: '#fff', padding: '20px 18px 40px', boxShadow: '-10px 0 30px rgba(0,0,0,0.15)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#8794a8', fontWeight: 700, letterSpacing: 1 }}>ORDER</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#12284c' }}>{order.id}</div>
            <div style={{ fontSize: '0.78rem', color: '#718096' }}>{fdate(order.created_at)} · {SRC[order.source || 'website'] || order.source}</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ border: 0, background: '#eef2f8', borderRadius: 8, width: 34, height: 34, fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '14px 0' }}>
          <select value={order.status} onChange={e => onStatus(order.id, e.target.value)} style={{ ...btn, color: '#12284c' }}>
            {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button style={btn} onClick={() => printOrderDocs([order], 'invoice', shop)}>🧾 Invoice</button>
          <button style={btn} onClick={() => printOrderDocs([order], 'slip', shop)}>📦 Packing slip</button>
          {order.customer_phone && <a style={btn} href={`tel:${order.customer_phone}`}>📞 Call</a>}
          {phone88.length >= 12 && <a style={btn} href={`https://wa.me/${phone88}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>}
        </div>

        <div style={{ fontWeight: 800, color: '#12284c', margin: '16px 0 6px' }}>Items</div>
        {ls.map((l, i) => {
          const unit = multi ? Number(l.price) || 0 : Number(order.product_price) || 0;
          return (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid #eef1f6' }}>
              <div><div style={{ fontWeight: 650, color: '#17243b' }}>{l.product_name}</div>{variant(l) && <div style={{ fontSize: '0.75rem', color: '#718096' }}>{variant(l)}</div>}</div>
              <div style={{ textAlign: 'right', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{l.quantity} × {tk(unit)}<div style={{ fontWeight: 700 }}>{tk(unit * (Number(l.quantity) || 1))}</div></div>
            </div>
          );
        })}
        {row('Subtotal', tk(subtotal(order)))}
        {Number(order.discount) > 0 && row(`Discount${order.coupon_code ? ' (' + order.coupon_code + ')' : ''}`, <span style={{ color: '#15803d' }}>-{tk(Number(order.discount))}</span>)}
        {row('Delivery', tk(order.delivery_charge))}
        {row('Total', <span style={{ color: '#2563eb', fontSize: '1rem' }}>{tk(total(order))}</span>)}
        {row('Payment', `${PAY[order.payment_method] || order.payment_method}${order.transaction_id ? ' · TrxID ' + order.transaction_id : ''}`)}
        {Number(order.advance_amount) > 0 && row(`Advance (${PAY[order.advance_method || ''] || order.advance_method}) — check it arrived`, tk(Number(order.advance_amount)))}
        {row('Courier collects', <b style={{ color: codDue(order) ? '#b45309' : '#15803d' }}>{codDue(order) ? tk(codDue(order)) : '৳0 (paid)'}</b>)}
        {order.customer_reply && row('Customer on WhatsApp', <span style={{ color: order.customer_reply === 'confirmed' ? '#15803d' : '#b91c1c' }}>{order.customer_reply === 'confirmed' ? '✓ Confirmed the order' : '✗ Cancelled the order'}</span>)}
        {courier && row('Courier', `${courier.tracking_code} · ${courier.courier_status || 'booked'}`)}
        {!courier && actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>{actions}</div>}

        <div style={{ fontWeight: 800, color: '#12284c', margin: '18px 0 6px' }}>Customer</div>
        {riskText(order.risk_flags).map(t => <div key={t} style={{ background: '#fee2e2', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6 }}>🚩 {t}</div>)}
        {onBlock && <button style={{ ...btn, color: '#b91c1c', marginBottom: 6 }} onClick={onBlock}>⛔ Block customer</button>}
        {row('Name', order.customer_name || '—')}
        {row('Phone', order.customer_phone || '—')}
        {order.customer_email && row('Email', order.customer_email)}
        {order.booking_date ? row('Booking', `📅 ${order.booking_date} · ${order.booking_time || ''}`) : row('Area', order.delivery_location === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka')}
        <div style={{ fontSize: '0.86rem', color: '#17243b', padding: '8px 0', lineHeight: 1.5 }}>{order.customer_address}</div>

        {chat && chat.messages && chat.messages.length > 0 && (<>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 6px' }}>
            <div style={{ fontWeight: 800, color: '#12284c' }}>Conversation <span style={{ fontWeight: 600, color: '#8794a8', fontSize: '0.78rem' }}>· {CHAT_LABEL[chat.platform] || chat.platform}</span></div>
            {onOpenInbox && <button style={{ ...btn, padding: '5px 10px' }} onClick={onOpenInbox}>Open in Inbox</button>}
          </div>
          <div style={{ background: '#f6f8fc', border: '1px solid #e6ebf3', borderRadius: 12, padding: 10, maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {chat.messages.slice(-30).map((m, i) => {
              const me = m.role !== 'user';
              return (<div key={i} style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '85%', background: me ? '#2563eb' : '#fff', color: me ? '#fff' : '#17243b', border: me ? 0 : '1px solid #e2e8f0', borderRadius: 12, padding: '7px 10px', fontSize: '0.82rem', lineHeight: 1.45, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {m.message}<div style={{ fontSize: '0.66rem', opacity: 0.7, marginTop: 3, textAlign: 'right' }}>{me ? 'Shop · ' : ''}{fdate(m.timestamp)}</div>
              </div>);
            })}
          </div>
        </>)}

        <div style={{ fontWeight: 800, color: '#12284c', margin: '18px 0 6px' }}>Private note</div>
        <div style={{ fontSize: '0.75rem', color: '#8794a8', marginBottom: 6 }}>Only you see this (e.g. "called, will pay advance", "gift wrap"). It also prints on the packing slip.</div>
        <textarea value={note} maxLength={1000} onChange={e => { setNote(e.target.value); setSaving(''); }} rows={3}
          style={{ width: '100%', border: '1px solid #dbe3f0', borderRadius: 9, padding: 10, fontSize: '0.88rem', fontFamily: 'inherit', boxSizing: 'border-box' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <button disabled={saving === 'saving' || note === (order.owner_note || '')}
            onClick={async () => { setSaving('saving'); setSaving((await onSaveNote(order.id, note)) ? 'saved' : 'error'); }}
            style={{ ...btn, background: '#2563eb', color: '#fff', border: 0, opacity: (saving === 'saving' || note === (order.owner_note || '')) ? 0.5 : 1 }}>
            {saving === 'saving' ? 'Saving…' : 'Save note'}
          </button>
          {saving === 'saved' && <span style={{ color: '#15803d', fontSize: '0.8rem', fontWeight: 700 }}>✓ Saved</span>}
          {saving === 'error' && <span style={{ color: '#b91c1c', fontSize: '0.8rem', fontWeight: 700 }}>Could not save — try again</span>}
        </div>
      </div>
    </div>
  );
}
