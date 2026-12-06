import * as React from 'react'

type ToastVariant = 'default' | 'success' | 'warning' | 'danger'

interface ToastItem {
  id: string
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

const listeners: Array<(toasts: ToastItem[]) => void> = []
let toastStore: ToastItem[] = []

function dispatch(toast: ToastItem) {
  toastStore = [...toastStore, toast]
  listeners.forEach(l => l(toastStore))

  const duration = toast.duration ?? 5000
  if (duration > 0) {
    setTimeout(() => {
      toastStore = toastStore.filter(t => t.id !== toast.id)
      listeners.forEach(l => l(toastStore))
    }, duration)
  }
}

export function toast(opts: Omit<ToastItem, 'id'>) {
  dispatch({ id: crypto.randomUUID(), ...opts })
}

toast.success = (title: string, description?: string) =>
  toast({ title, description, variant: 'success' })

toast.error = (title: string, description?: string) =>
  toast({ title, description, variant: 'danger' })

toast.warning = (title: string, description?: string) =>
  toast({ title, description, variant: 'warning' })

export function useToast() {
  const [toasts, setToasts] = React.useState<ToastItem[]>(toastStore)

  React.useEffect(() => {
    listeners.push(setToasts)
    return () => {
      const idx = listeners.indexOf(setToasts)
      if (idx > -1) listeners.splice(idx, 1)
    }
  }, [])

  return { toasts }
}
