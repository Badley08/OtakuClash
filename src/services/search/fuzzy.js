import Fuse from 'fuse.js'

// Recherche floue légère via Fuse.js (posts, hashtags, groupes et utilisateurs)
export function fuzzySearchItems(items, query, keys, options = {}) {
  const cleanQuery = String(query || '').trim()
  if (!cleanQuery) return items

  const fuse = new Fuse(items, {
    keys,
    threshold: 0.35,
    ignoreLocation: true,
    includeScore: false,
    ...options,
  })

  return fuse.search(cleanQuery).map((entry) => entry.item)
}
