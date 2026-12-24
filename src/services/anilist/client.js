// Client léger pour l'API GraphQL publique d'AniList

const ANILIST_ENDPOINT = 'https://graphql.anilist.co'

const SEARCH_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(search: $search, sort: POPULARITY_DESC) {
        id
        type
        format
        episodes
        chapters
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

const MEDIA_BY_ID_QUERY = `
  query ($id: Int!) {
    Media(id: $id) {
      id
      type
      episodes
      chapters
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

export async function fetchAniListMediaById(mediaId) {
  const id = Number(mediaId)
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('invalid_anilist_media_id')

  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query: MEDIA_BY_ID_QUERY,
      variables: { id },
    }),
  })
  if (!response.ok) throw new Error('anilist_unavailable')

  const json = await response.json()
  const media = json?.data?.Media
  if (!media || Number(media.id) !== id) throw new Error('anilist_media_not_found')
  const type = media.type === 'MANGA' ? 'MANGA' : media.type === 'ANIME' ? 'ANIME' : ''
  const maxProgress = Number(type === 'MANGA' ? media.chapters : media.episodes)
  return {
    id: String(media.id),
    type,
    maxProgress: Number.isInteger(maxProgress) && maxProgress > 0 ? maxProgress : 0,
  }
}
