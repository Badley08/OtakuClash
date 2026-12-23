import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  fetchModStats,
  fetchReports,
  removeReportDoc,
  setUserRole,
  updateReportStatus,
} from '@/services/firebase/admin.js'
import { firebaseAuth } from '@/services/firebase/config.js'

// Store de modération et d'administration (signalements, mod_stats, rôles)
export const useAdminStore = defineStore('admin', () => {
  const reports = ref([])
  const modStats = ref([])
  const loaded = ref(false)

  async function loadDashboard() {
    try {
      const [remoteReports, remoteStats] = await Promise.all([
        fetchReports(50),
        fetchModStats(),
      ])
      reports.value = remoteReports
      modStats.value = remoteStats
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement admin :', error)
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

  return {
    reports,
    modStats,
    loaded,
    loadDashboard,
    resolveReport,
    deleteReport,
    changeRole,
  }
})
