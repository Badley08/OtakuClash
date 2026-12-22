import { defineStore } from 'pinia'
import { ref } from 'vue'

// Store des notifications toast (remplace totalement les alertes natives)
export const useToastStore = defineStore('toast', () => {
  const items = ref([])
  let nextId = 1

  function push(message, type = 'info', duration = 3200) {
    const id = nextId++
    items.value.push({ id, message, type })
    if (duration > 0) {
      setTimeout(() => remove(id), duration)
    }
    return id
  }

  function remove(id) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return {
    items,
    push,
    remove,
    success: (msg, duration) => push(msg, 'success', duration),
    error: (msg, duration) => push(msg, 'error', duration),
    warning: (msg, duration) => push(msg, 'warning', duration),
    info: (msg, duration) => push(msg, 'info', duration),
  }
})
