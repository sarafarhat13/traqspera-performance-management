import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { ModusWcAlert, ModusWcToast } from '@trimble-oss/moduswebcomponents-react'

type SubmitToastMessage = {
  title: string
  description: string
}

type SubmitToastItem = SubmitToastMessage & { id: number }

type ShowSubmitToast = (message: SubmitToastMessage) => void

const SubmitToastContext = createContext<ShowSubmitToast | null>(null)

const TOAST_DELAY_MS = 4000

export function useSubmitToast(): ShowSubmitToast {
  const show = useContext(SubmitToastContext)
  if (!show) {
    throw new Error('useSubmitToast must be used within SubmitToastProvider')
  }
  return show
}

export function SubmitToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<SubmitToastItem | null>(null)

  const showSubmitToast = useCallback<ShowSubmitToast>((message) => {
    setToast({ ...message, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current))
    }, TOAST_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <SubmitToastContext.Provider value={showSubmitToast}>
      {children}
      <div aria-live="polite" aria-atomic="false">
        {toast ? (
          <ModusWcToast
            key={toast.id}
            position="bottom-end"
            delay={TOAST_DELAY_MS}
            customClass="tq-submit-toast"
          >
            <ModusWcAlert
              variant="success"
              role="status"
              dismissible
              alertTitle={toast.title}
              alertDescription={toast.description}
              onDismissClick={() => setToast(null)}
            />
          </ModusWcToast>
        ) : null}
      </div>
    </SubmitToastContext.Provider>
  )
}
