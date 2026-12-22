// Client léger pour l'API GraphQL publique d'AniList

const ANILIST_ENDPOINT = 'https://graphql.anilist.co'

const SEARCH_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(search: $search, sort: POPULARITY_DESC) {
        id
        type
        format
        seasonYear
        genres
        averageScore
        title {
          romaji
          english
          native
        }
        coverImage {
          medium
          large
        }
        siteUrl
      }
    }
  }
`

export async function searchAniListMedia(searchTerm, perPage = 6) {
  const clean = String(searchTerm || '').trim()
  if (!clean) return []

  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query: SEARCH_QUERY,
      variables: { search: clean, perPage },
    }),
  })

  if (!response.ok) {
    throw new Error('Impossible de joindre AniList.')
  }

  const json = await response.json()
  return json?.data?.Page?.media || []
}
