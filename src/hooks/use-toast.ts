import * as React from 'react'

export type ToastVariant = 'default' | 'destructive' | 'success'

export interface ToastPayload {
  title: string
  description?: string
  variant?: ToastVariant
}

interface ToastRecord extends ToastPayload {
  id: string
}

type Listener = (toasts: ToastRecord[]) => void

const TOAST_LIMIT = 5
const TOAST_REMOVE_DELAY = 4200

let count = 0
function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return `toast-${count}`
}

const toastMemory: { toasts: ToastRecord[] } = { toasts: [] }
const listeners = new Set<Listener>()

function pushToast(record: ToastRecord) {
  toastMemory.toasts = [record, ...toastMemory.toasts].slice(0, TOAST_LIMIT)
  listeners.forEach((l) => l([...toastMemory.toasts]))
}

function removeToast(id: string) {
  toastMemory.toasts = toastMemory.toasts.filter((t) => t.id !== id)
  listeners.forEach((l) => l([...toastMemory.toasts]))
}

/** Affiche une notification (pattern léger type shadcn / sonner). */
export function toast(payload: ToastPayload) {
  const id = genId()
  const record: ToastRecord = {
    id,
    title: payload.title,
    description: payload.description,
    variant: payload.variant ?? 'default',
  }
  pushToast(record)
  window.setTimeout(() => removeToast(id), TOAST_REMOVE_DELAY)
}

export function useToastState() {
  const [toasts, setToasts] = React.useState<ToastRecord[]>(toastMemory.toasts)

  React.useEffect(() => {
    const listener: Listener = (next) => setToasts(next)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  const dismiss = React.useCallback((id: string) => {
    removeToast(id)
  }, [])

  return { toasts, dismiss }
}
