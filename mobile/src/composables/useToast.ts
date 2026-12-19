import { ref } from 'vue'

export type ToastTone = 'primary' | 'success' | 'warning' | 'danger' | 'blue' | 'pink'

interface ToastState {
  visible: boolean
  message: string
  tone: ToastTone
  seq: number
}

const state = ref<ToastState>({
  visible: false,
  message: '',
  tone: 'primary',
  seq: 0,
})

let dismissTimer: number | undefined

export function showAppToast(message: string, tone: ToastTone = 'primary', duration = 1900): void {
  state.value = {
    visible: true,
    message,
    tone,
    seq: state.value.seq + 1,
  }
  if (dismissTimer) window.clearTimeout(dismissTimer)
  dismissTimer = window.setTimeout(() => {
    state.value.visible = false
  }, duration)
}

export function useToast() {
  return {
    toastState: state,
    showToast: showAppToast,
    showSuccess: (msg: string) => showAppToast(msg, 'success'),
    showWarning: (msg: string) => showAppToast(msg, 'warning'),
    showError: (msg: string) => showAppToast(msg, 'danger', 2600),
    showInfo: (msg: string) => showAppToast(msg, 'blue'),
  }
}
