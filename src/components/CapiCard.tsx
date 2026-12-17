// Facebook Conversions API: every order is also sent to Facebook from the server (ad blockers and iPhones can't stop it).
// Automorai-made pixels work by themselves; for the shop's own pixel the owner pastes an access token from Events Manager.
import { useState } from 'react';

const API = 'https://n8n2.kingpurefood.com/webhook/automorai/website-settings';

export default function CapiCard({ slug, settings, ready, authHeader, onSaved }: {
  slug: string; settings: Record<string, unknown>; ready: boolean;
  authHeader: () => Promise<Record<string, string>>; onSaved: () => void;
}) {
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const pixel = String(settings.fb_pixel_id || '');
  const on = settings.capi_on === true;
  const ownToken = settings.capi_token_set === true;
  const save = async (value: string) => {
    if (!ready) { setMsg('Settings are still loading — try again in a moment.'); return; }
    if (value !== '__clear__' && !/^[A-Za-z0-9_|.-]{30,600}$/.test(value.trim())) { setMsg('This does not look like an access token. Copy the whole token from Events Manager.'); return; }
    setBusy(true); setMsg('');
    try {
      const body: Record<string, unknown> = { ...settings, business_slug: slug, fb_capi_token: value.trim() };
      delete body.capi_on; delete body.capi_token_set;
      const r = await fetch(`${API}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d && d.success) { setToken(''); setMsg(value === '__clear__' ? '✅ Token removed.' : '✅ Saved. New orders are now sent to Facebook from the server too.'); onSaved(); }
      else setMsg('❌ Could not save.');
    } catch { setMsg('❌ Could not save. Check your internet and try again.'); }
    setBusy(false);
  };
  if (!pixel) return null;
  return (
    <div className="amr-card amr-form" style={{ marginBottom: '16px' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', color: '#12284c' }}>⚡ Conversions API (server tracking)</h3>
      <p style={{ color: '#718096', fontSize: '0.8rem', margin: '0 0 10px', lineHeight: 1.5 }}>
        Every order is also sent to Facebook straight from our server — ad blockers and iPhones cannot stop it, so Facebook sees more of your real sales and your ads learn faster.
        The website pixel and the server send the same order number, so Facebook counts each sale once.
      </p>
      <div style={{ display: 'inline-block', padding: '5px 10px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700, marginBottom: 10,
        background: on ? '#e8f7ee' : '#fff7e6', color: on ? '#15803d' : '#b45309' }}>
        {on ? (ownToken ? '● On — using your access token' : '● On — automatic (pixel made by Automorai)') : '● Off — add an access token below'}
      </div>
      {on && (
        <details style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#29405f', lineHeight: 1.55 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>🎯 Fewer fake orders from ads — how to use it</summary>
          <div style={{ marginTop: 6 }}>
            When you mark an order <b>Delivered</b> (or the courier does), we send Facebook <b>OrderDelivered</b>. When an order is <b>Cancelled</b> or returned, we send <b>OrderCancelled</b>.
            Facebook only learns from this if your ads use it:
            <ol style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              <li>Events Manager → <b>Custom conversions</b> → <b>Create</b> → choose event <b>OrderDelivered</b> → name it "Delivered order".</li>
              <li>In your sales campaign's ad set, set the conversion event to <b>Delivered order</b> instead of Purchase. Facebook then looks for people who really take the parcel.</li>
              <li>Optional: Audiences → <b>Custom audience</b> → Website → event <b>OrderCancelled</b> (last 180 days) → <b>exclude</b> it in your ad sets.</li>
            </ol>
            <div style={{ marginTop: 6, color: '#718096' }}>Works best with about 50 delivered orders a week. Delivered orders count for ads only if delivered within about 7 days.</div>
          </div>
        </details>
      )}
      {(!on || ownToken) && (<>
        <div style={{ fontSize: '0.8rem', color: '#29405f', margin: '4px 0 6px', lineHeight: 1.55 }}>
          <b>Get the token:</b> Facebook Events Manager → your pixel ({pixel}) → <b>Settings</b> → <b>Conversions API</b> → <b>Generate access token</b> → copy it here.
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder={ownToken ? 'Paste a new token to replace the saved one' : 'Paste the access token'} autoComplete="off"
            style={{ flex: '1 1 260px', padding: '9px', border: '1px solid #dbe3f0', borderRadius: 8, fontSize: '0.85rem' }} />
          <button type="button" className="amr-btn amr-btn-primary" style={{ color: '#fff' }} disabled={busy || !token.trim()} onClick={() => save(token)}>{busy ? 'Saving…' : 'Save token'}</button>
          {ownToken && <button type="button" className="amr-btn" disabled={busy} onClick={() => save('__clear__')}>Remove</button>}
        </div>
        <div style={{ fontSize: '0.72rem', color: '#8794a8', marginTop: 6 }}>The token is stored encrypted and is never shown again.</div>
      </>)}
      {msg && <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 8, color: msg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>{msg}</div>}
    </div>
  );
}
