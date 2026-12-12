import {demo, monthlyCost} from './model.js?v=050';

export const propertyTypes = ['Student room', 'Studio', 'Apartment', 'Shared housing', 'House', 'Unknown'];

export function restoreSaved(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(row => {
    if (!row || typeof row.id !== 'string') return false;
    const original = demo.find(item => item.id === row.id);
    // Keep demo rows only if the visitor changed a field or its favorite status.
    return !original || Object.keys(original).some(key => (row[key] ?? null) !== (original[key] ?? null));
  });
}

export function asPublicLead(lead, favoriteIds) {
  const id = 'public:' + lead.id;
  return {...lead, id, public: true, favorite: favoriteIds.has(id), status: '', epc: lead.epc || 'Unknown'};
}

export function typeOf(listing) {
  if (propertyTypes.includes(listing.type)) return listing.type;
  if (listing.id === 'demo-4') return 'Studio';
  if (listing.id.startsWith('demo-')) return 'Apartment';
  return 'Unknown';
}

export function hasPartialCost(listing) {
  return listing.starting || listing.fees == null || listing.utilities == null;
}

export function filterCatalog(rows, filters, label = item => item.name) {
  const {query = '', budget = Infinity, type = '', bedrooms = 0, favorites = false} = filters;
  const needle = query.trim().toLowerCase();
  return rows.filter(item => {
    const haystack = [item.name, item.address, item.provider, label(item)].join(' ').toLowerCase();
    return haystack.includes(needle) && monthlyCost(item) <= budget
      && (!type || typeOf(item) === type) && (!bedrooms || item.bedrooms >= bedrooms)
      && (!favorites || item.favorite);
  });
}
