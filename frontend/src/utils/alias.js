const ACCENT_VARIANTS = ['pine', 'teal', 'terracotta', 'amber', 'forest', 'slate'];

export function aliasInitials(alias) {
  if (!alias || typeof alias !== 'string') return 'UH';
  const cleaned = alias.trim();
  if (!cleaned) return 'UH';
  const capitals = cleaned.match(/[A-Z]/g);
  if (capitals && capitals.length >= 2) {
    return `${capitals[0]}${capitals[1]}`;
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function aliasAccent(alias) {
  if (!alias || typeof alias !== 'string') return ACCENT_VARIANTS[0];
  let hash = 0;
  for (let i = 0; i < alias.length; i += 1) {
    hash = (hash * 31 + alias.charCodeAt(i)) >>> 0;
  }
  return ACCENT_VARIANTS[hash % ACCENT_VARIANTS.length];
}
