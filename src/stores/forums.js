import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  addForumReply,
  createForumTopic,
  fetchForumReplies,
  fetchForumTopics,
} from '@/services/firebase/forums.js'
import { firebaseAuth } from '@/services/firebase/config.js'

export const FORUM_CATEGORIES = [
  { id: 'all', label: 'Tous' },
  { id: 'anime', label: 'Anime' },
  { id: 'manga', label: 'Manga' },
  { id: 'theories', label: 'Théories' },
  { id: 'community', label: 'Communauté' },
]

// Store des forums communautaires connecté à Firestore
export const useForumsStore = defineStore('forums', () => {
  const topics = ref([])
  const loaded = ref(false)
  const loading = ref(false)
  const activeCategory = ref('all')

  async function loadTopics() {
    if (loading.value) return
    loading.value = true
    try {
      topics.value = await fetchForumTopics(30)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement forums :', error)
      topics.value = []
    } finally {
      loaded.value = true
      loading.value = false
    }
  }

  async function createTopic({ title, body, category, author }) {
    const authorUid = firebaseAuth.currentUser?.uid || ''
    const topic = {
      id: `topic-${Date.now()}`,
      title: title.trim(),
      body: body.trim(),
      category: category || 'anime',
      author,
      authorUid,
      repliesCount: 0,
      replies: [],
      createdAt: Date.now(),
    }
    topics.value.unshift(topic)

    try {
      topic.id = await createForumTopic({
        title: topic.title,
        body: topic.body,
        category: topic.category,
        author,
        authorUid,
      })
    } catch (error) {
      console.error('[OtakuClash] Erreur création sujet forum :', error)
    }
    return topic
  }

  async function loadReplies(topicId) {
    const target = topics.value.find((t) => t.id === topicId)
    if (!target) return
    try {
      target.replies = await fetchForumReplies(topicId)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement réponses forum :', error)
    }
  }

  async function replyToTopic(topicId, { author, text }) {
    const target = topics.value.find((t) => t.id === topicId)
    if (!target) return
    const authorUid = firebaseAuth.currentUser?.uid || ''
    const reply = {
      id: `reply-${Date.now()}`,
      author,
      authorUid,
      text: text.trim(),
      createdAt: Date.now(),
    }
    if (!Array.isArray(target.replies)) target.replies = []
    target.replies.push(reply)
    target.repliesCount = (target.repliesCount || 0) + 1

    try {
      reply.id = await addForumReply(topicId, {
        author,
        authorUid,
        text: reply.text,
      })
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi réponse forum :', error)
    }
  }

  return {
    topics,
    loaded,
    loading,
    activeCategory,
    loadTopics,
    createTopic,
    loadReplies,
    replyToTopic,
  }
})
