// Settings card: advance payment on Cash on Delivery orders + the list of blocked customers.
import { useEffect, useState } from 'react';
import { loadBlocked, patchSettings, type Blocked } from './fraud';

export default function FraudCard({ slug, settings, ready, authHeader }: {
  slug: string; settings: Record<string, unknown>; ready: boolean; authHeader: () => Promise<Record<string, string>>;
}) {
  const [mode, setMode] = useState('off');
  const [amount, setAmount] = useState('');
  const [who, setWho] = useState('all');
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!ready) return;
    setMode(String(settings.advance_mode || 'off')); setAmount(String(settings.advance_amount || '')); setWho(String(settings.advance_who || 'all'));
  }, [ready, slug, settings.advance_mode, settings.advance_amount, settings.advance_who]);
  useEffect(() => {
    let off = false; setBlocked(null); setMsg('');
    if (slug) loadBlocked(slug, authHeader).then(b => { if (!off) setBlocked(b); }).catch(() => { if (!off) setMsg('❌ Could not load the block list.'); });
    return () => { off = true; };
  }, [slug]);
  const save = async () => {
    if (mode === 'fixed' && !(Number(amount) > 0)) { setMsg('❌ Enter the advance amount.'); return; }
    if (mode !== 'off' && !settings.bkash_number && !settings.nagad_number) { setMsg('❌ First add your bKash or Nagad number in Payment methods.'); return; }
    setBusy(true); setMsg('');
    const ok = await patchSettings(slug, { advance_mode: mode, advance_amount: amount, advance_who: who }, authHeader);
    if (ok) Object.assign(settings, { advance_mode: mode, advance_amount: amount, advance_who: who });
    setMsg(ok ? '✅ Saved.' : '❌ Could not save.'); setBusy(false);
  };
  const unblock = async (kind: keyof Blocked, v: string) => {
    if (!blocked) return;
    const next = { ...blocked, [kind]: blocked[kind].filter(x => x !== v) };
    if (await patchSettings(slug, { blocked: next }, authHeader)) setBlocked(next); else setMsg('❌ Could not unblock.');
  };
  const inp: React.CSSProperties = { padding: '9px', border: '1px solid #dbe3f0', borderRadius: 8, fontSize: '0.85rem', width: '100%', boxSizing: 'border-box' };
  const lbl: React.CSSProperties = { fontSize: '0.75rem', color: '#5e6d88', display: 'block' };
  return (
    <div className="amr-card amr-form" style={{ marginBottom: 16 }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', color: '#12284c' }}>🛡️ Fake order protection</h3>
      <p style={{ color: '#718096', fontSize: '0.78rem', margin: '0 0 12px' }}>Ask for an advance on Cash on Delivery orders from your website. The customer sends money to your bKash/Nagad and types the Transaction ID. Check that the money arrived before you ship. After turning this on, use "Update to Latest Design" once on your website.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10 }}>
        <label style={lbl}>Advance<select style={inp} value={mode} onChange={e => setMode(e.target.value)}><option value="off">Off</option><option value="delivery">Delivery charge</option><option value="fixed">Fixed amount</option></select></label>
        {mode === 'fixed' && <label style={lbl}>Amount ৳<input style={inp} type="number" min={1} value={amount} onChange={e => setAmount(e.target.value)} /></label>}
        {mode !== 'off' && <label style={lbl}>Who pays<select style={inp} value={who} onChange={e => setWho(e.target.value)}><option value="all">Everyone</option><option value="outside">Outside Dhaka only</option><option value="risky">Only risky customers (warned orders)</option></select></label>}
      </div>
      <button type="button" className="amr-btn amr-btn-primary" style={{ color: '#fff', marginTop: 10 }} disabled={busy || !ready} onClick={save}>{busy ? 'Saving…' : 'Save advance rule'}</button>
      {msg && <span style={{ marginLeft: 10, fontSize: '0.82rem', fontWeight: 600, color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</span>}
      <div style={{ marginTop: 16, fontWeight: 700, color: '#12284c', fontSize: '0.88rem' }}>Blocked customers</div>
      {blocked && !blocked.phones.length && !blocked.devices.length && <div style={{ color: '#8794a8', fontSize: '0.8rem' }}>Nobody is blocked. Use "Block customer" inside an order.</div>}
      {blocked && (['phones', 'devices'] as const).flatMap(k => blocked[k].map(v => (
        <div key={k + v} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #eef2f8', fontSize: '0.83rem', color: '#17243b' }}>
          <span>{k === 'phones' ? '📱 ' + v : '💻 Device ' + v.slice(0, 8)}</span>
          <button type="button" onClick={() => unblock(k, v)} style={{ border: '1px solid #dbe3f0', background: '#f6f9ff', color: '#1d4ed8', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}>Unblock</button>
        </div>)))}
    </div>
  );
}
