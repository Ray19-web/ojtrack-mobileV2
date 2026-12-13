export const pctOf = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);

export const initials = (n) => n.split(' ').filter((w) => w && !w.endsWith('.')).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const opts = (arr) => arr.map((x) => ({ k: x, l: x }));

export const merge = (ovr, it) => ({ ...it, ...(ovr[it.id] || {}) });
