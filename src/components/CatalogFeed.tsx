// Product feed link for Meta Commerce Manager (Facebook/Instagram Shop, catalog ads) and Google Merchant Center (free listings).
import { useState } from 'react';

const FEED_API = 'https://n8n2.kingpurefood.com/webhook/automorai/feed';

export default function CatalogFeedCard({ slug, live, target }: { slug: string; live: boolean; target: 'facebook' | 'google' }) {
  const [copied, setCopied] = useState(false);
  if (!slug) return null;
  const url = `${FEED_API}?shop=${encodeURIComponent(slug)}`;
  const steps = target === 'facebook'
    ? ['Open Meta Commerce Manager → Catalogs → + Add catalog (E-commerce).', 'Data sources → Data feed → "Use a URL" and paste this link. Choose daily updates.', 'Connect the catalog to your Facebook Page and Instagram shop, and to your Pixel for retargeting ads (people who viewed a product but did not buy).']
    : ['Open Google Merchant Center → Products → Add products → "Add products from a file".', 'Choose "Enter a link to your file" and paste this link. Schedule: daily.', 'Turn on Free listings — your products can show on Google Search and Shopping for free.'];
  return (
    <div className="amr-card" style={{ marginBottom: '16px' }}>
      <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: '#12284c' }}>🛍️ Product catalog feed {target === 'facebook' ? '(Facebook & Instagram Shop)' : '(Google Shopping)'}</h3>
      <p style={{ margin: '0 0 10px', color: '#52647d', fontSize: '0.85rem' }}>
        {target === 'facebook' ? 'Show all your products on your Facebook Page / Instagram shop and run catalog ads. Prices and stock update by themselves.' : 'List your products on Google for free. Prices and stock update by themselves.'}
      </p>
      {!live ? <div style={{ color: '#8794a8', fontSize: '0.85rem' }}>Your website must be live first — then your feed link appears here.</div> : (<>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          <input readOnly value={url} className="amr-input" style={{ flex: '1 1 260px', fontSize: '0.8rem' }} onFocus={e => e.currentTarget.select()} />
          <button className="amr-btn" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }}>{copied ? '✓ Copied' : 'Copy link'}</button>
          <a className="amr-btn" href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>Preview</a>
        </div>
        <ol style={{ margin: 0, paddingLeft: '18px', color: '#52647d', fontSize: '0.82rem', lineHeight: 1.7 }}>{steps.map(s => <li key={s}>{s}</li>)}</ol>
        <div style={{ fontSize: '0.75rem', color: '#8794a8', marginTop: '8px' }}>Only products with a photo and a price are included. Each product links to its own page on your website.</div>
      </>)}
    </div>
  );
}
