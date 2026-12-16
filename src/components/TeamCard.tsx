// Team: let staff log in with their own email and handle orders (and, for managers, products & stock) without the owner's password.
import { useEffect, useState } from 'react';

const API = 'https://n8n2.kingpurefood.com/webhook/automorai/team';
type Member = { email: string; role: 'orders' | 'manager'; added_at?: string };

export default function TeamCard({ slug, authHeader }: { slug: string; authHeader: () => Promise<Record<string, string>> }) {
  const [list, setList] = useState<Member[] | null>(null);
  const [email, setEmail] = useState(''); const [role, setRole] = useState<'orders' | 'manager'>('orders');
  const [msg, setMsg] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { (async () => {
    try { const r = await fetch(`${API}?business_slug=${encodeURIComponent(slug)}`, { headers: await authHeader() }); const d = await r.json(); setList(d && d.success ? d.staff : []); } catch { setList([]); }
  })(); }, [slug]);
  const save = async (next: Member[]) => {
    setSaving(true); setMsg('');
    try {
      const r = await fetch(`${API}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({ business_slug: slug, staff: next }) });
      const d = await r.json();
      if (d && d.success) { setList(d.staff); setMsg('✅ Saved'); setEmail(''); } else setMsg('❌ ' + ((d && d.error) || 'Could not save'));
    } catch { setMsg('❌ Could not save'); }
    setSaving(false);
  };
  const inp: React.CSSProperties = { padding: '9px', border: '1px solid #dbe3f0', borderRadius: '8px', fontSize: '0.85rem' };
  return (
    <div className="amr-card amr-form" style={{ marginBottom: '16px' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', color: '#12284c' }}>👥 Team</h3>
      <p style={{ color: '#718096', fontSize: '0.78rem', margin: '0 0 12px' }}>Add your staff by email. They sign up on automorai.com with that email and see only their part. <b>Orders</b> = see and confirm orders, call customers, change status, print. <b>Manager</b> = Orders + products and stock. Money (Accounts), Settings and Billing stay owner-only.</p>
      {list === null ? <div style={{ color: '#8794a8' }}>Loading…</div> : (<>
        {list.length === 0 && <div style={{ color: '#8794a8', fontSize: '0.85rem', marginBottom: '8px' }}>No staff yet.</div>}
        {list.map(m => (
          <div key={m.email} style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid #eef2f8', fontSize: '0.86rem', flexWrap: 'wrap' }}>
            <span style={{ flex: 1, color: '#17243b', fontWeight: 600 }}>{m.email}</span>
            <select value={m.role} style={inp} onChange={e => save(list.map(x => x.email === m.email ? { ...x, role: e.target.value as Member['role'] } : x))}><option value="orders">Orders</option><option value="manager">Manager</option></select>
            <button disabled={saving} onClick={() => { if (window.confirm(`Remove ${m.email}?`)) save(list.filter(x => x.email !== m.email)); }} style={{ border: 0, background: 'none', color: '#b91c1c', cursor: 'pointer', fontWeight: 700 }}>Remove</button>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          <input type="email" placeholder="staff@email.com" value={email} onChange={e => setEmail(e.target.value)} style={{ ...inp, flex: '1 1 220px' }} />
          <select value={role} onChange={e => setRole(e.target.value as Member['role'])} style={inp}><option value="orders">Orders</option><option value="manager">Manager</option></select>
          <button className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={saving || !/^\S+@\S+\.\S+$/.test(email.trim()) || list.length >= 10}
            onClick={() => save([...list.filter(x => x.email !== email.trim().toLowerCase()), { email: email.trim().toLowerCase(), role }])}>{saving ? 'Saving…' : '+ Add'}</button>
        </div>
        {msg && <div style={{ fontSize: '0.8rem', marginTop: '6px', color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</div>}
      </>)}
    </div>
  );
}
