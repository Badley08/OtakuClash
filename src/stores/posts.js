import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SEED_POSTS } from '@/data/seed.js'
import { fuzzySearchItems } from '@/services/search/fuzzy.js'

// Store des publications (flux ouvert en lecture, interactions réservées aux comptes connectés)
export const usePostsStore = defineStore('posts', () => {
  const posts = ref(SEED_POSTS.map((post) => ({ ...post, comments: [...post.comments] })))
  const activeType = ref('all') // 'all' | 'quiz' | 'video' | 'image' | 'citation'
  const activeHashtag = ref('')
  const respectLanguagePrefs = ref(true)
  const createModalOpen = ref(false)
  const quizAnswers = ref({})

  const popularHashtags = computed(() => {
    const counts = new Map()
    for (const post of posts.value) {
      for (const tag of post.hashtags || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag)
  })

  function filteredFeed(preferredLanguages = []) {
    return posts.value.filter((post) => {
      if (activeType.value !== 'all' && post.type !== activeType.value) {
        return false
      }
      if (activeHashtag.value && !(post.hashtags || []).includes(activeHashtag.value)) {
        return false
      }
      if (respectLanguagePrefs.value && preferredLanguages.length > 0) {
        return preferredLanguages.includes(post.language)
      }
      return true
    })
  }

  function searchPosts(query) {
    return fuzzySearchItems(posts.value, query, [
      'title',
      'description',
      'hashtags',
      'author.pseudo',
      'citation.text',
      'citation.source',
    ])
  }

  function toggleLike(postId) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target) return false
    target.likedByMe = !target.likedByMe
    target.likes += target.likedByMe ? 1 : -1
    return target.likedByMe
  }

  function addComment(postId, authorName, text) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target) return false
    target.comments.push({
      id: `c-${Date.now()}`,
      author: authorName,
      text: text.trim(),
      createdAt: Date.now(),
    })
    return true
  }

  function answerQuiz(postId, optionIndex) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target || !target.quiz) return { alreadyAnswered: false, correct: false }
    if (quizAnswers.value[postId] !== undefined) {
      return { alreadyAnswered: true, correct: quizAnswers.value[postId] === target.quiz.correctIndex }
    }
    quizAnswers.value[postId] = optionIndex
    return {
      alreadyAnswered: false,
      correct: optionIndex === target.quiz.correctIndex,
      xpReward: target.quiz.xpReward || 10,
    }
  }

  function addPost(postPayload) {
    posts.value.unshift({
      id: `post-${Date.now()}`,
      createdAt: Date.now(),
      likes: 0,
      likedByMe: false,
      comments: [],
      ...postPayload,
    })
  }

  return {
    posts,
    activeType,
    activeHashtag,
    respectLanguagePrefs,
    createModalOpen,
    quizAnswers,
    popularHashtags,
    filteredFeed,
    searchPosts,
    toggleLike,
    addComment,
    answerQuiz,
    addPost,
  }
})
