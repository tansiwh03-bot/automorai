// Fake-order warnings written by the order server (extra.risk_flags) and the shop's block list.
const SETTINGS_API = 'https://n8n2.kingpurefood.com/webhook/automorai/website-settings';
export type Blocked = { phones: string[]; devices: string[] };

export const riskText = (flags?: string): string[] => String(flags || '').split(',').filter(Boolean).map(f => {
  const [k, n] = f.split(':');
  if (k === 'device_many_phones') return `Same device used ${n} different numbers`;
  if (k === 'many_orders_1h') return `${n} orders within 1 hour`;
  if (k === 'cancelled_before') return `Cancelled ${n} order(s) here before`;
  return f;
});

export async function loadBlocked(slug: string, auth: () => Promise<Record<string, string>>): Promise<Blocked> {
  const r = await fetch(`${SETTINGS_API}/coupons?business_slug=${encodeURIComponent(slug)}`, { headers: await auth() });
  const d = await r.json();
  if (!d?.success || !d.blocked) throw new Error('load failed');
  return d.blocked as Blocked;
}

// patch_only: the server writes just these fields and leaves the rest of the shop settings alone
export async function patchSettings(slug: string, patch: Record<string, unknown>, auth: () => Promise<Record<string, string>>): Promise<boolean> {
  try {
    const r = await fetch(`${SETTINGS_API}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await auth()) },
      body: JSON.stringify({ ...patch, business_slug: slug, patch_only: true }) });
    const d = await r.json();
    return !!d?.success;
  } catch { return false; }
}

export async function blockCustomer(slug: string, phone: string, device: string, auth: () => Promise<Record<string, string>>): Promise<boolean> {
  try {
    const b = await loadBlocked(slug, auth);
    const p = String(phone || '').replace(/[^0-9]/g, '').replace(/^88(?=01)/, '');
    return await patchSettings(slug, { blocked: { phones: p ? [...b.phones, p] : b.phones, devices: device ? [...b.devices, device] : b.devices } }, auth);
  } catch { return false; }
}
