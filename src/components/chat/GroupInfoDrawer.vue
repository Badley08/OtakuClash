<script setup>
import { computed, ref, watch } from 'vue'
import { X, Shield, ShieldOff, UserMinus, UserPlus, Crown, Lock } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useSocialStore } from '@/stores/social.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'

// Panneau d'informations du groupe façon WhatsApp (rôles admin, expulsion bloquée pour admins, invitation)
const emit = defineEmits(['close'])

const chats = useChatsStore()
const social = useSocialStore()
const auth = useAuthStore()
const toast = useToastStore()

const inviteQuery = ref('')
const codeDraft = ref('')

const currentUid = computed(() => auth.user?.uid || '')
const group = computed(() => chats.activeGroup)
const iAmOwner = computed(() => chats.isOwner(group.value, currentUid.value))
const iAmAdmin = computed(() => chats.isAdmin(group.value, currentUid.value))

watch(
  () => group.value?.inviteCode,
  (val) => {
    codeDraft.value = String(val || '')
  },
  { immediate: true }
)

async function toggleOnlyAdmins() {
  if (!group.value) return
  const next = !group.value.onlyAdminsCanSend
  const ok = await chats.updateSettings({ onlyAdminsCanSend: next })
  if (ok) {
    toast.success(
      next
        ? 'Restriction activée : seuls les admins peuvent écrire.'
        : 'Tous les membres peuvent écrire à nouveau.'
    )
  }
}

async function saveInviteCode() {
  const ok = await chats.updateSettings({ inviteCode: codeDraft.value.trim() })
  if (ok) {
    toast.success(
      codeDraft.value.trim()
        ? 'Code d’invitation enregistré.'
        : 'Code d’invitation désactivé.'
    )
  }
}

const inviteCandidates = computed(() => {
  const existing = new Set(group.value?.memberUids || [])
  const q = inviteQuery.value.trim().toLowerCase()
  return social.users
    .filter((u) => u.uid && !existing.has(u.uid))
    .filter((u) => !q || String(u.pseudo || '').toLowerCase().includes(q))
    .slice(0, 5)
})

async function handlePromote(member) {
  const ok = await chats.promoteMember(member.uid)
  if (ok) toast.success(`${member.pseudo} est maintenant administrateur.`)
}

async function handleDemote(member) {
  const ok = await chats.demoteMember(member.uid)
  if (ok) toast.info(`${member.pseudo} n’est plus administrateur.`)
}

async function handleKick(member) {
  const res = await chats.kickMember(member.uid)
  if (res.ok) {
    toast.info(`${member.pseudo} a été retiré du groupe.`)
  } else if (res.reason === 'is_admin') {
    toast.warning('Impossible de retirer un administrateur du groupe.')
  }
}

async function handleInvite(member) {
  const ok = await chats.inviteMember(member)
  if (ok) toast.success(`${member.pseudo} a été ajouté au groupe.`)
}
</script>

<template>
  <div
    v-if="group"
    class="fixed inset-0 z-[110] flex items-center justify-center p-4"
    style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
    @click.self="emit('close')"
  >
    <div class="oc-card w-full max-w-md max-h-[85vh] overflow-y-auto p-5 grid gap-4 oc-animate-pop">
      <header class="flex items-center justify-between gap-2">
        <div>
          <h2 class="text-lg font-extrabold text-white">{{ group.name }}</h2>
          <p class="text-xs font-semibold" style="color: var(--mu);">{{ group.description }}</p>
        </div>
        <button
          type="button"
          class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd);"
          @click="emit('close')"
        >
          <X :size="16" />
        </button>
      </header>

      <!-- Liste des membres -->
      <div class="grid gap-2">
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">
          Membres ({{ group.members?.length || 1 }})
        </h3>

        <div
          v-for="member in group.members"
          :key="member.uid"
          class="flex items-center justify-between gap-2 p-2.5 rounded-xl border"
          style="background: var(--s2); border-color: var(--bd);"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <AvatarBadge :name="member.pseudo" :src="member.avatarUrl || ''" :size="34" />
            <div class="min-w-0">
              <p class="text-sm font-extrabold text-white truncate">{{ member.pseudo }}</p>
              <p class="text-[10px] font-bold flex items-center gap-1" style="color: var(--cyan);">
                <Crown v-if="chats.isOwner(group, member.uid)" :size="10" style="color: var(--yel);" />
                <span v-if="chats.isOwner(group, member.uid)" style="color: var(--yel);">Créateur</span>
                <span v-else-if="chats.isAdmin(group, member.uid)">Admin</span>
                <span v-else style="color: var(--mu);">Membre</span>
              </p>
            </div>
          </div>

          <div
            v-if="iAmAdmin && member.uid !== currentUid && !chats.isOwner(group, member.uid)"
            class="flex items-center gap-1 shrink-0"
          >
            <button
              v-if="iAmOwner && !chats.isAdmin(group, member.uid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--cyan);"
              title="Nommer admin"
              @click="handlePromote(member)"
            >
              <Shield :size="14" />
            </button>

            <button
              v-if="iAmOwner && chats.isAdmin(group, member.uid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--yel);"
              title="Retirer le rôle admin"
              @click="handleDemote(member)"
            >
              <ShieldOff :size="14" />
            </button>

            <!-- Impossible de virer un admin -->
            <button
              v-if="!chats.isAdmin(group, member.uid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--red);"
              title="Retirer du groupe"
              @click="handleKick(member)"
            >
              <UserMinus :size="14" />
            </button>
          </div>
        </div>
      </div>

      <!-- Paramètres & restrictions WhatsApp (admins) -->
      <div v-if="iAmAdmin" class="grid gap-3 pt-2 border-t" style="border-color: var(--bd);">
        <h3 class="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style="color: var(--cyan);">
          <Lock :size="12" />
          Restrictions & Accès
        </h3>

        <label class="flex items-center justify-between gap-3 text-xs font-bold text-white cursor-pointer">
          <span>Seuls les admins peuvent écrire</span>
          <input
            type="checkbox"
            class="toggle toggle-info toggle-sm"
            :checked="group.onlyAdminsCanSend"
            @change="toggleOnlyAdmins"
          />
        </label>

        <form class="flex items-center gap-2" @submit.prevent="saveInviteCode">
          <input
            v-model="codeDraft"
            type="text"
            class="oc-input py-1.5 text-xs"
            placeholder="Code d’invitation (vide = ouvert)"
          />
          <button type="submit" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs shrink-0">OK</button>
        </form>
      </div>

      <!-- Inviter un membre (visible pour admins) -->
      <div v-if="iAmAdmin" class="grid gap-2 pt-2 border-t" style="border-color: var(--bd);">
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">
          Ajouter un membre
        </h3>
        <input v-model="inviteQuery" type="search" class="oc-input py-2 text-xs" placeholder="Chercher un pseudo…" />
        <div v-if="inviteCandidates.length" class="grid gap-1.5">
          <div
            v-for="cand in inviteCandidates"
            :key="cand.uid"
            class="flex items-center justify-between gap-2 p-2 rounded-xl"
            style="background: var(--bg);"
          >
            <span class="text-xs font-bold text-white truncate">{{ cand.pseudo }}</span>
            <button type="button" class="oc-btn oc-btn-cyan py-1 px-2.5 text-[11px]" @click="handleInvite(cand)">
              <UserPlus :size="12" />
              <span>Ajouter</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
