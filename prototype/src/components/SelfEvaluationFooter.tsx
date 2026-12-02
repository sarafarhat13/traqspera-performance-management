import { useCallback, useState } from 'react'
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcModal,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import { useModusDialog } from '../utils/useModusDialog'
import { useSubmitToast } from './SubmitToast'

type SelfEvaluationActionsProps = {
  onSaveForLater: () => void
  onSubmit: () => void
}

const SELF_EVAL_SUBMIT_CONFIRM_MODAL_ID = 'self-eval-submit-confirm'

export function SelfEvaluationActions({ onSaveForLater, onSubmit }: SelfEvaluationActionsProps) {
  const showSubmitToast = useSubmitToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const closeConfirm = useCallback(() => setConfirmOpen(false), [])
  const { requestClose } = useModusDialog(
    SELF_EVAL_SUBMIT_CONFIRM_MODAL_ID,
    confirmOpen,
    closeConfirm,
  )

  const confirmSubmit = () => {
    requestClose()
    onSubmit()
    showSubmitToast({
      title: 'Review submitted',
      description: 'Your self-evaluation was submitted.',
    })
  }

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <ModusWcButton variant="outlined" color="tertiary" size="sm" onButtonClick={onSaveForLater}>
          Save for later
        </ModusWcButton>
        <ModusWcButton
          variant="filled"
          color="primary"
          size="sm"
          onButtonClick={() => setConfirmOpen(true)}
        >
          <ModusWcIcon name="paper_plane" size="xs" decorative />
          Submit
        </ModusWcButton>
      </div>

      <ModusWcModal
        modalId={SELF_EVAL_SUBMIT_CONFIRM_MODAL_ID}
        backdrop="default"
        position="center"
        showClose
        aria-label="Submit self-evaluation"
      >
        <span slot="header">Submit self-evaluation</span>
        <div slot="content">
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            label="Submit your self-evaluation? You won't be able to edit it after submitting."
          />
        </div>
        <div slot="footer" className="flex w-full flex-wrap justify-end gap-2">
          <ModusWcButton variant="outlined" color="tertiary" size="sm" onButtonClick={requestClose}>
            Cancel
          </ModusWcButton>
          <ModusWcButton variant="filled" color="primary" size="sm" onButtonClick={confirmSubmit}>
            <ModusWcIcon name="paper_plane" size="xs" decorative />
            Submit
          </ModusWcButton>
        </div>
      </ModusWcModal>
    </>
  )
}
