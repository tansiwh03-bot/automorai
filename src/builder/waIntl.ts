// wa.me needs the country code: 01XXXXXXXXX → 8801XXXXXXXXX
export const waIntl = (v: unknown): string => {
  const n = String(v ?? '').replace(/[^0-9]/g, '');
  if (n.length === 11 && n.startsWith('01')) return '88' + n;
  if (n.length === 10 && n.startsWith('1')) return '880' + n;
  return n;
};
