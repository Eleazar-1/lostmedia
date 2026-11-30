/** Icono de Material Symbols para cada categoría (se usa cuando una publicación no tiene foto). */
const CATEGORY_ICONS: Record<string, string> = {
  ELECTRONICS: 'devices',
  KEYS: 'key',
  WALLETS_BAGS: 'wallet',
  DOCUMENTS: 'badge',
  CLOTHING: 'apparel',
  JEWELRY: 'diamond',
  PETS: 'pets',
  SCHOOL: 'backpack',
  SPORTS: 'sports_tennis',
  OTHER: 'category'
};

export function categoryIcon(category: string | null | undefined): string {
  return (category && CATEGORY_ICONS[category]) || 'category';
}
