import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  fetchModStats,
  fetchReports,
  removeReportDoc,
  setUserRole,
  updateReportStatus,
} from '@/services/firebase/admin.js'
import {
  banCommunityUser as banCommunityUserRequest,
  fetchCommunityBans,
  unbanCommunityUser as unbanCommunityUserRequest,
} from '@/services/firebase/moderation.js'
import { firebaseAuth } from '@/services/firebase/config.js'

// Store de modération et d'administration (signalements, mod_stats, rôles)
export const useAdminStore = defineStore('admin', () => {
  const reports = ref([])
  const modStats = ref([])
  const communityBans = ref([])
  const loaded = ref(false)

  async function loadDashboard() {
    try {
      const [remoteReports, remoteStats, remoteBans] = await Promise.all([
        fetchReports(50),
        fetchModStats(),
        fetchCommunityBans(),
      ])
      reports.value = remoteReports
      modStats.value = remoteStats
      communityBans.value = remoteBans
    } finally {
      loaded.value = true
    }
  }

  async function resolveReport(reportId, status = 'resolved') {
    const target = reports.value.find((r) => r.id === reportId)
    if (target) target.status = status
    try {
      await updateReportStatus(reportId, status, firebaseAuth.currentUser?.uid || '')
    } catch (error) {
      console.error('[OtakuClash] Erreur traitement signalement :', error)
    }
  }

  async function deleteReport(reportId) {
    reports.value = reports.value.filter((r) => r.id !== reportId)
    try {
      await removeReportDoc(reportId)
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression signalement :', error)
    }
  }

  async function changeRole(uid, role) {
    try {
      await setUserRole(uid, role)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur changement rôle :', error)
      return false
    }
  }

  async function banCommunityUser(uid, reason = '') {
    const result = await banCommunityUserRequest(uid, reason)
    communityBans.value = [
      { uid, ...result, bannedAt: Date.now() },
      ...communityBans.value.filter((ban) => ban.uid !== uid),
    ]
    return result
  }

  async function unbanCommunityUser(uid) {
    await unbanCommunityUserRequest(uid)
    communityBans.value = communityBans.value.filter((ban) => ban.uid !== uid)
  }

  return {
    reports,
    modStats,
    communityBans,
    loaded,
    loadDashboard,
    resolveReport,
    deleteReport,
    changeRole,
    banCommunityUser,
    unbanCommunityUser,
  }
})
