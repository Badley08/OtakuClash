import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { fuzzySearchItems } from '@/services/search/fuzzy.js'
import {
  addPostComment,
  createFirestorePost,
  fetchRecentPosts,
  setPostLike,
} from '@/services/firebase/firestore.js'
import { firebaseAuth } from '@/services/firebase/config.js'

const SAVED_KEY = 'otakuclash_saved_posts_v1'

function loadSavedIds() {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// Store des publications connecté à Firestore (aucun faux compte/post injecté en production)
export const usePostsStore = defineStore('posts', () => {
  const savedIds = ref(loadSavedIds())
  const posts = ref([])
  const loaded = ref(false)
  const loading = ref(false)

  const activeType = ref('all') // 'all' | 'quiz' | 'video' | 'image' | 'citation'
  const activeHashtag = ref('')
  const respectLanguagePrefs = ref(true)
  const createModalOpen = ref(false)
  const quizAnswers = ref({})

  const savedPosts = computed(() => posts.value.filter((post) => post.savedByMe))

  const popularHashtags = computed(() => {
    const counts = new Map()
    for (const post of posts.value) {
      for (const tag of post.hashtags || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag)
  })

  async function loadRealPosts() {
    if (loading.value) return
    loading.value = true
    try {
      const remote = await fetchRecentPosts(25)
      posts.value = remote.map((post) => ({
        ...post,
        likes: Number(post.likes) || 0,
        likedByMe: Boolean(post.likedByMe),
        savedByMe: savedIds.value.includes(post.id),
        comments: Array.isArray(post.comments) ? post.comments : [],
      }))
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement publications :', error)
      posts.value = []
    } finally {
      loaded.value = true
      loading.value = false
    }
  }

  function filteredFeed(preferredLanguages = [], blockedPseudos = []) {
    return posts.value.filter((post) => {
      if (blockedPseudos.includes(post.author?.pseudo)) return false
      if (activeType.value !== 'all' && post.type !== activeType.value) return false
      if (activeHashtag.value && !(post.hashtags || []).includes(activeHashtag.value)) return false
      if (respectLanguagePrefs.value && preferredLanguages.length > 0) {
        return preferredLanguages.includes(post.language)
      }
      return true
    })
  }

  function postsByAuthor(pseudo) {
    return posts.value.filter(
      (post) => String(post.author?.pseudo || '').toLowerCase() === String(pseudo || '').toLowerCase()
    )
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

  function toggleLike(postId, forceLike = false) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target) return false
    if (forceLike && target.likedByMe) return true
    target.likedByMe = !target.likedByMe
    target.likes += target.likedByMe ? 1 : -1

    const uid = firebaseAuth.currentUser?.uid
    if (uid) {
      setPostLike(postId, uid, target.likedByMe).catch((error) => {
        console.error('[OtakuClash] Erreur like Firestore :', error)
      })
    }
    return target.likedByMe
  }

  function toggleSave(postId) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target) return false
    target.savedByMe = !target.savedByMe
    if (target.savedByMe && !savedIds.value.includes(postId)) {
      savedIds.value.push(postId)
    } else if (!target.savedByMe) {
      savedIds.value = savedIds.value.filter((id) => id !== postId)
    }
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds.value))
    } catch {
      // Ignore les erreurs de stockage local
    }
    return target.savedByMe
  }

  function addComment(postId, authorName, text) {
    const target = posts.value.find((item) => item.id === postId)
    if (!target) return false
    const cleanText = text.trim()
    const comment = {
      id: `c-${Date.now()}`,
      author: authorName,
      authorUid: firebaseAuth.currentUser?.uid || '',
      text: cleanText,
      createdAt: Date.now(),
      likes: 0,
      likedByMe: false,
      replies: [],
    }
    target.comments.push(comment)

    addPostComment(postId, {
      author: authorName,
      authorUid: firebaseAuth.currentUser?.uid || '',
      text: cleanText,
    }).catch((error) => {
      console.error('[OtakuClash] Erreur commentaire Firestore :', error)
    })
    return true
  }

  function toggleCommentLike(postId, commentId) {
    const post = posts.value.find((item) => item.id === postId)
    const comment = post?.comments?.find((item) => item.id === commentId)
    if (!comment) return false
    comment.likedByMe = !comment.likedByMe
    comment.likes = (comment.likes || 0) + (comment.likedByMe ? 1 : -1)
    return comment.likedByMe
  }

  function addCommentReply(postId, commentId, authorName, text) {
    const post = posts.value.find((item) => item.id === postId)
    const comment = post?.comments?.find((item) => item.id === commentId)
    if (!comment) return false
    if (!Array.isArray(comment.replies)) comment.replies = []
    comment.replies.push({
      id: `r-${Date.now()}`,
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

  async function addPost(postPayload) {
    const authorUid = firebaseAuth.currentUser?.uid || postPayload.author?.uid || ''
    const tempId = `post-${Date.now()}`
    const localPost = {
      id: tempId,
      authorUid,
      createdAt: Date.now(),
      likes: 0,
      likedByMe: false,
      savedByMe: false,
      comments: [],
      ...postPayload,
    }
    posts.value.unshift(localPost)

    try {
      const realId = await createFirestorePost({
        ...postPayload,
        authorUid,
      })
      localPost.id = realId
    } catch (error) {
      console.error('[OtakuClash] Erreur création publication Firestore :', error)
    }
  }

  return {
    posts,
    loaded,
    loading,
    savedPosts,
    activeType,
    activeHashtag,
    respectLanguagePrefs,
    createModalOpen,
    quizAnswers,
    popularHashtags,
    loadRealPosts,
    filteredFeed,
    postsByAuthor,
    searchPosts,
    toggleLike,
    toggleSave,
    addComment,
    toggleCommentLike,
    addCommentReply,
    answerQuiz,
    addPost,
  }
})
