import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ModusWcButton,
  ModusWcCard,
  ModusWcDivider,
  ModusWcIcon,
  ModusWcModal,
  ModusWcSelect,
  ModusWcTabs,
  ModusWcTextarea,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import type { ITab } from '@trimble-oss/moduswebcomponents'
import type {
  PerformanceReview,
  ReviewCycle,
  ReviewTemplate,
  SupportingDocumentAttachment,
} from '../types'
import { usePerformance } from '../context/PerformanceContext'
import { readInputString } from '../utils/modusFormEvents'
import { formatDate } from '../utils/status'
import {
  cycleIncludesRatingScale,
  MANAGER_OVERALL_RATING_KEY,
  needsManagerReview,
  readManagerOverallRatingValue,
  statusAfterManagerPhaseComplete,
} from '../utils/workflow'
import { TraqsperaPageBody, TraqsperaPageHeader } from './TraqsperaPageHeader'
import { TRAQ_CARD_CLASS } from '../layouts/traqsperaShellConstants'
import { seedQuestionAnswerKeys } from '../utils/questionReview'
import { PerformanceRatingScaleField, ReadOnlyRatingField } from './PerformanceRatingScaleField'
import { SupportingDocumentsSection } from './SupportingDocumentsSection'
import { SubmittedSupportingDocuments } from './SubmittedSupportingDocuments'
import { managerReviewAllowsSupportingDocuments } from '../utils/supportingDocuments'
import { formatEmployeeNameWithCode } from '../utils/employeeCode'
import { ReturnReviewToEmployeeAction } from './ReturnReviewToEmployeeAction'
import { useModusDialog } from '../utils/useModusDialog'
import { useSubmitToast } from './SubmitToast'
const AUTO_SAVE_MS = 800
const MANAGER_SUBMIT_CONFIRM_MODAL_ID = 'manager-submit-confirm-modal'

const TAB_CURRENT = 0
const TAB_PAST = 1
const REVIEW_TABS: ITab[] = [{ label: 'Current Review' }, { label: 'Past Reviews' }]

function readStoredRating(answers?: Record<string, string>): number {
  const raw = answers?.[MANAGER_OVERALL_RATING_KEY]
  if (!raw) return 0
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : 0
}

function answersEqual(left: Record<string, string>, right: Record<string, string>): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    if ((left[key] ?? '') !== (right[key] ?? '')) return false
  }
  return true
}

function reviewCompletedAt(review: PerformanceReview): string | undefined {
  return review.acknowledgement?.completedAt ?? review.managerReview?.completedAt
}

function readOnlyReviewNote(review: PerformanceReview): string {
  const completedAt = reviewCompletedAt(review)
  switch (review.status) {
    case 'completed':
      return completedAt
        ? `Completed ${formatDate(completedAt)}. This review is read only.`
        : 'This review is complete and read only.'
    case 'acknowledgement_pending':
      return 'Your feedback was submitted and is awaiting employee acknowledgement. This review is read only.'
    case 'not_started':
    case 'self_eval_pending':
      return "This review is still with the employee. You can add your feedback once it's ready for your review."
    default:
      return "This review isn't open for your feedback right now. It is read only."
  }
}

function ReadOnlyReviewCard({
  review,
  cycle,
  template,
  employeeName,
  managerName,
}: {
  review: PerformanceReview
  cycle?: ReviewCycle
  template: ReviewTemplate
  employeeName: string
  managerName: string
}) {
  const employeeSubmitted = Boolean(review.selfEval?.completedAt)
  const managerSubmitted = Boolean(review.managerReview?.completedAt)
  const showRating = Boolean(cycle?.ratingScale && cycleIncludesRatingScale(cycle) && managerSubmitted)
  const employeeDocuments = review.selfEval?.supportingDocuments ?? []
  const managerDocuments = managerSubmitted ? (review.managerReview?.supportingDocuments ?? []) : []
  const acknowledgementDocuments = review.acknowledgement?.supportingDocuments ?? []

  return (
    <ModusWcCard bordered padding="compact" customClass={TRAQ_CARD_CLASS}>
      <ModusWcTypography
        hierarchy="p"
        size="xs"
        customClass="!m-0 mb-4 text-[var(--modus-wc-color-base-content-low-contrast)]"
        label={readOnlyReviewNote(review)}
      />

      <div className="tq-readonly-review flex flex-col gap-6">
        {template.questions.map((q, index) => (
          <div key={q.id} className="flex flex-col gap-2">
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              weight="semibold"
              customClass="!m-0"
              label={`${index + 1}. ${q.label}`}
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="flex flex-col gap-1">
                <ModusWcTypography hierarchy="p" size="xs" weight="semibold" customClass="!m-0" label="Employee response" />
                <ModusWcTextarea
                  rows={3}
                  readonly
                  value={review.selfEval?.answers?.[q.id] ?? ''}
                  placeholder="No response provided."
                  aria-label={`Employee response for ${q.label}`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <ModusWcTypography hierarchy="p" size="xs" weight="semibold" customClass="!m-0" label="Manager feedback" />
                <ModusWcTextarea
                  rows={3}
                  readonly
                  value={managerSubmitted ? (review.managerReview?.answers?.[q.id] ?? '') : ''}
                  placeholder="No feedback provided."
                  aria-label={`Manager feedback for ${q.label}`}
                />
              </div>
            </div>
          </div>
        ))}
        {showRating && cycle?.ratingScale ? (
          <>
            <ModusWcDivider />
            <ReadOnlyRatingField
              ratingScale={cycle.ratingScale}
              value={readManagerOverallRatingValue(cycle, review)}
            />
          </>
        ) : null}
        {employeeSubmitted || employeeDocuments.length > 0 ? (
          <>
            <ModusWcDivider />
            <SubmittedSupportingDocuments documents={employeeDocuments} ownerName={employeeName} />
          </>
        ) : null}
        {managerSubmitted ? (
          <>
            <ModusWcDivider />
            <SubmittedSupportingDocuments
              documents={managerDocuments}
              ownerName={managerName}
              heading="Manager supporting documents"
              attachedWith="their review"
            />
          </>
        ) : null}
        {acknowledgementDocuments.length > 0 ? (
          <>
            <ModusWcDivider />
            <SubmittedSupportingDocuments
              documents={acknowledgementDocuments}
              ownerName={employeeName}
              heading="Acknowledgement documents"
              attachedWith="their acknowledgement"
            />
          </>
        ) : null}
      </div>
    </ModusWcCard>
  )
}

export function ManagerReviewForm() {
  const {
    state,
    saveManagerReview,
    saveManagerReviewDraft,
    setView,
    getReview,
    getCycle,
    getTemplate,
    getPerson,
  } = usePerformance()
  const showSubmitToast = useSubmitToast()
  const review = state.selectedReviewId ? getReview(state.selectedReviewId) : undefined
  const cycle = review ? getCycle(review.cycleId) : undefined
  const template = cycle ? getTemplate(cycle.templateId) : undefined
  const employee = review ? getPerson(review.employeeId) : undefined
  const includesRatingScale = cycle ? cycleIncludesRatingScale(cycle) : false
  const ratingScale = cycle?.ratingScale

  const [activeTab, setActiveTab] = useState(TAB_CURRENT)
  const [selectedPastReviewId, setSelectedPastReviewId] = useState<string | null>(null)

  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    seedQuestionAnswerKeys(template?.questions ?? [], review?.managerReview?.answers),
  )

  const [overallRating, setOverallRating] = useState(() =>
    readStoredRating(review?.managerReview?.answers),
  )

  const [supportingDocuments, setSupportingDocuments] = useState<SupportingDocumentAttachment[]>(
    () => review?.managerReview?.supportingDocuments ?? [],
  )
  const showSupportingDocuments = managerReviewAllowsSupportingDocuments(cycle)

  const [draftDirty, setDraftDirty] = useState(false)
  const [draftSaveState, setDraftSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false)
  const [showValidation, setShowValidation] = useState(false)
  const [blockedSubmitCount, setBlockedSubmitCount] = useState(0)
  const questionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (blockedSubmitCount === 0) return
    const firstInvalid = questionsRef.current?.querySelector<HTMLElement>('[data-invalid="true"]')
    firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    firstInvalid
      ?.querySelector<HTMLElement>('textarea, input:not(.modus-wc-rating-hidden)')
      ?.focus({ preventScroll: true })
  }, [blockedSubmitCount])
  const closeSubmitConfirm = useCallback(() => setSubmitConfirmOpen(false), [])
  const { requestClose: requestCloseSubmitConfirm } = useModusDialog(
    MANAGER_SUBMIT_CONFIRM_MODAL_ID,
    submitConfirmOpen,
    closeSubmitConfirm,
  )
  const lastPersistedRef = useRef<Record<string, string>>({})

  const reviewId = review?.id
  const employeeId = review?.employeeId

  const pastReviews = useMemo(() => {
    if (!employeeId) return []
    return state.reviews
      .filter(
        (candidate) =>
          candidate.employeeId === employeeId &&
          candidate.id !== reviewId &&
          candidate.status === 'completed',
      )
      .sort((left, right) =>
        (reviewCompletedAt(right) ?? '').localeCompare(reviewCompletedAt(left) ?? ''),
      )
  }, [state.reviews, employeeId, reviewId])

  const pastReviewOptions = useMemo(
    () =>
      pastReviews.map((past) => ({
        label: getCycle(past.cycleId)?.name ?? 'Performance review',
        value: past.id,
      })),
    [pastReviews, getCycle],
  )

  const selectedPastReview =
    pastReviews.find((past) => past.id === selectedPastReviewId) ?? pastReviews[0]
  const selectedPastCycle = selectedPastReview ? getCycle(selectedPastReview.cycleId) : undefined
  const selectedPastTemplate = selectedPastCycle
    ? getTemplate(selectedPastCycle.templateId)
    : undefined

  useEffect(() => {
    setActiveTab(TAB_CURRENT)
    setSelectedPastReviewId(null)
  }, [reviewId])

  const buildPayload = useCallback(() => {
    const payload = { ...answers }
    if (includesRatingScale && overallRating > 0) {
      payload[MANAGER_OVERALL_RATING_KEY] = String(overallRating)
    }
    return payload
  }, [answers, includesRatingScale, overallRating])

  const persistDraft = useCallback(() => {
    if (!review) return
    const payload = buildPayload()
    if (answersEqual(payload, lastPersistedRef.current)) return

    setDraftSaveState('saving')
    saveManagerReviewDraft(
      review.id,
      payload,
      showSupportingDocuments ? supportingDocuments : undefined,
    )
    lastPersistedRef.current = payload
    setDraftDirty(false)
    setDraftSaveState('saved')
  }, [buildPayload, review, saveManagerReviewDraft, showSupportingDocuments, supportingDocuments])

  useEffect(() => {
    if (!review || !draftDirty) return

    const timer = window.setTimeout(() => {
      persistDraft()
    }, AUTO_SAVE_MS)

    return () => window.clearTimeout(timer)
  }, [answers, overallRating, supportingDocuments, draftDirty, persistDraft, review])

  useEffect(() => {
    if (!review || !template) return
    const seed = seedQuestionAnswerKeys(template.questions, review.managerReview?.answers)
    if (includesRatingScale) {
      const rating = readStoredRating(review.managerReview?.answers)
      if (rating > 0) {
        seed[MANAGER_OVERALL_RATING_KEY] = String(rating)
      }
    }
    lastPersistedRef.current = seed
    setAnswers(seed)
    setSupportingDocuments(review.managerReview?.supportingDocuments ?? [])
    setDraftDirty(false)
    setDraftSaveState('idle')
    setShowValidation(false)
  }, [review?.id, template, includesRatingScale, review?.managerReview?.supportingDocuments])

  if (!review || !template) {
    return (
      <TraqsperaPageBody>
        <ModusWcTypography hierarchy="p" size="md" label="Select a team review to continue." />
      </TraqsperaPageBody>
    )
  }

  const canEditCurrentReview = cycle
    ? needsManagerReview(cycle, review)
    : review.status === 'manager_pending'
  const lastSavedAt = review.managerReview?.savedAt
  const employeeSupportingDocuments = review.selfEval?.supportingDocuments ?? []
  const managerName = getPerson(review.managerId)?.name ?? 'Manager'

  const markDirty = () => {
    setDraftDirty(true)
    setDraftSaveState('idle')
  }

  const handleCancel = () => {
    if (draftDirty) {
      persistDraft()
    }
    setView('manager_dashboard')
  }

  const handleSaveDraft = () => {
    persistDraft()
  }

  const missingRequiredIds = new Set(
    template.questions
      .filter((q) => q.required && !(answers[q.id] ?? '').trim())
      .map((q) => q.id),
  )
  // Templates with no required questions still need at least one answer.
  const invalidQuestionIds =
    missingRequiredIds.size === 0 && !hasDraftContent(buildPayload())
      ? new Set(template.questions.map((q) => q.id))
      : missingRequiredIds
  const ratingMissing = includesRatingScale && Boolean(ratingScale) && overallRating <= 0
  const submitBlocked = invalidQuestionIds.size > 0 || ratingMissing

  const handleSubmitClick = () => {
    if (submitBlocked) {
      setShowValidation(true)
      setBlockedSubmitCount((count) => count + 1)
      return
    }
    setShowValidation(false)
    setSubmitConfirmOpen(true)
  }

  const submittedAt = review.managerReview?.savedAt ?? new Date().toISOString()
  const sendsToAcknowledgement = cycle
    ? statusAfterManagerPhaseComplete(cycle, {
        ...review,
        managerReview: { answers: buildPayload(), completedAt: submittedAt, savedAt: submittedAt },
      }) === 'acknowledgement_pending'
    : false
  const employeeName = employee?.name ?? 'the employee'
  const submitConfirmMessage = sendsToAcknowledgement
    ? `Submit your review for ${employeeName}? It will be sent to them for acknowledgement, and you won't be able to edit it after submitting.`
    : `Submit your review for ${employeeName}? You won't be able to edit it after submitting.`

  const confirmSubmit = () => {
    requestCloseSubmitConfirm()
    saveManagerReview(
      review.id,
      buildPayload(),
      showSupportingDocuments ? supportingDocuments : undefined,
    )
    showSubmitToast({
      title: 'Review submitted',
      description: `Your review for ${employeeName} was submitted.`,
    })
  }

  const draftStatusLabel =
    draftSaveState === 'saving'
      ? 'Saving draft…'
      : draftSaveState === 'saved' && lastSavedAt
        ? `Draft saved ${formatDate(lastSavedAt)}`
        : lastSavedAt && hasDraftContent(buildPayload())
          ? `Draft saved ${formatDate(lastSavedAt)}`
          : 'Changes save automatically while you work.'

  return (
    <TraqsperaPageBody>
      <TraqsperaPageHeader
        title={`Review — ${
          employee ? formatEmployeeNameWithCode(employee.name, employee.id) : ''
        }`}
        subtitle={cycle?.name ?? ''}
        onBack={handleCancel}
        backAriaLabel="Back to team reviews"
        actions={
          <ReturnReviewToEmployeeAction
            reviewId={review.id}
            onReturned={() => setView('manager_dashboard')}
          />
        }
      />

      <div className="flex flex-col gap-3">
        <div className="tq-employee-reviews-tabs min-w-0">
          <ModusWcTabs
            tabs={REVIEW_TABS}
            activeTabIndex={activeTab}
            tabStyle="boxed"
            size="sm"
            customClass="tq-employee-reviews-tabs__strip"
            aria-label="Employee reviews"
            onTabChange={(e: CustomEvent<{ previousTab: number; newTab: number }>) =>
              setActiveTab(e.detail.newTab)
            }
          />
        </div>

        <div
          role="tabpanel"
          aria-label="Current review"
          hidden={activeTab !== TAB_CURRENT}
          aria-hidden={activeTab !== TAB_CURRENT}
        >
          <div hidden={!canEditCurrentReview} aria-hidden={!canEditCurrentReview}>
            <ModusWcCard bordered padding="compact" customClass={TRAQ_CARD_CLASS}>
              <ModusWcTypography
                hierarchy="p"
                size="xs"
                customClass="!m-0 mb-4 text-[var(--modus-wc-color-base-content-low-contrast)]"
                label={draftStatusLabel}
                aria-live="polite"
              />

              <div ref={questionsRef} className="flex flex-col gap-6">
                {template.questions.map((q, index) => (
                  <div key={q.id} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded-lg bg-[var(--modus-wc-color-base-100)] p-3">
                      <ModusWcTypography hierarchy="p" size="xs" weight="semibold" label="Employee response" />
                      <ModusWcTypography hierarchy="p" size="sm" weight="semibold" label={q.label} />
                      <ModusWcTypography
                        hierarchy="p"
                        size="sm"
                        label={review.selfEval?.answers?.[q.id] ?? 'Not submitted'}
                      />
                    </div>
                    <div
                      className="flex flex-col gap-2"
                      data-invalid={showValidation && invalidQuestionIds.has(q.id) ? 'true' : undefined}
                    >
                      <ModusWcTypography
                        hierarchy="p"
                        size="sm"
                        weight="semibold"
                        label={`${index + 1}. Manager feedback${q.required ? ' *' : ''}`}
                      />
                      <ModusWcTextarea
                        rows={3}
                        value={answers[q.id] ?? ''}
                        required={q.required}
                        feedback={
                          showValidation && invalidQuestionIds.has(q.id)
                            ? { level: 'error', message: 'Manager feedback is required.' }
                            : undefined
                        }
                        aria-label={`Manager feedback for ${q.label}`}
                        onInputChange={(e) => {
                          markDirty()
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: readInputString(e as CustomEvent),
                          }))
                        }}
                      />
                    </div>
                  </div>
                ))}
                {employeeSupportingDocuments.length > 0 ? (
                  <>
                    <ModusWcDivider />
                    <SubmittedSupportingDocuments
                      documents={employeeSupportingDocuments}
                      ownerName={employee?.name ?? 'The employee'}
                    />
                  </>
                ) : null}
                {showSupportingDocuments ? (
                  <>
                    <ModusWcDivider />
                    <SupportingDocumentsSection
                      documents={supportingDocuments}
                      onDocumentsChange={(next) => {
                        markDirty()
                        setSupportingDocuments(next)
                      }}
                    />
                  </>
                ) : null}
                {includesRatingScale && ratingScale ? (
                  <>
                    <ModusWcDivider />
                    <div data-invalid={showValidation && ratingMissing ? 'true' : undefined}>
                      <PerformanceRatingScaleField
                        ratingScale={ratingScale}
                        value={overallRating}
                        error={showValidation && ratingMissing ? 'Overall rating is required.' : undefined}
                        onChange={(value) => {
                          markDirty()
                          setOverallRating(value)
                        }}
                      />
                    </div>
                  </>
                ) : null}
              </div>

              <div slot="footer" className="tq-card-footer-actions tq-manager-review-footer">
                <ModusWcButton
                  variant="outlined"
                  color="tertiary"
                  size="sm"
                  customClass="tq-manager-review-footer__cancel"
                  onButtonClick={handleCancel}
                >
                  Cancel
                </ModusWcButton>
                <div className="tq-manager-review-footer__primary-pair">
                  <ModusWcButton
                    variant="outlined"
                    color="tertiary"
                    size="sm"
                    disabled={draftSaveState === 'saving'}
                    onButtonClick={handleSaveDraft}
                  >
                    Save draft
                  </ModusWcButton>
                  <ModusWcButton
                    variant="filled"
                    color="primary"
                    size="sm"
                    onButtonClick={handleSubmitClick}
                  >
                    <ModusWcIcon name="paper_plane" size="xs" decorative />
                    Submit review
                  </ModusWcButton>
                </div>
              </div>
            </ModusWcCard>
          </div>

          <div hidden={canEditCurrentReview} aria-hidden={canEditCurrentReview}>
            <ReadOnlyReviewCard
              review={review}
              cycle={cycle}
              template={template}
              employeeName={employee?.name ?? 'The employee'}
              managerName={managerName}
            />
          </div>
        </div>

        <div
          role="tabpanel"
          aria-label="Past reviews"
          hidden={activeTab !== TAB_PAST}
          aria-hidden={activeTab !== TAB_PAST}
          className="flex flex-col gap-3"
        >
          <div hidden={pastReviews.length > 0} aria-hidden={pastReviews.length > 0}>
            <ModusWcCard bordered padding="compact" customClass={TRAQ_CARD_CLASS}>
              <ModusWcTypography
                hierarchy="p"
                size="sm"
                customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
                label={`${employee?.name ?? 'This employee'} has no completed past reviews yet.`}
              />
            </ModusWcCard>
          </div>

          <div
            hidden={pastReviews.length === 0}
            aria-hidden={pastReviews.length === 0}
            className="flex flex-col gap-3"
          >
            <div className="w-full max-w-xs">
              <ModusWcSelect
                size="sm"
                label="Review cycle"
                value={selectedPastReview?.id ?? ''}
                options={pastReviewOptions}
                onInputChange={(e) => setSelectedPastReviewId(readInputString(e as CustomEvent))}
              />
            </div>
            {selectedPastReview && selectedPastTemplate ? (
              <ReadOnlyReviewCard
                key={selectedPastReview.id}
                review={selectedPastReview}
                cycle={selectedPastCycle}
                template={selectedPastTemplate}
                employeeName={employee?.name ?? 'The employee'}
                managerName={getPerson(selectedPastReview.managerId)?.name ?? 'Manager'}
              />
            ) : null}
          </div>
        </div>
      </div>

      <ModusWcModal
        modalId={MANAGER_SUBMIT_CONFIRM_MODAL_ID}
        backdrop="default"
        position="center"
        showClose
        aria-label="Submit review"
      >
        <span slot="header">Submit review</span>
        <div slot="content">
          <ModusWcTypography hierarchy="p" size="sm" label={submitConfirmMessage} />
        </div>
        <div slot="footer" className="flex w-full flex-wrap justify-end gap-2">
          <ModusWcButton
            variant="outlined"
            color="tertiary"
            size="sm"
            onButtonClick={requestCloseSubmitConfirm}
          >
            Cancel
          </ModusWcButton>
          <ModusWcButton variant="filled" color="primary" size="sm" onButtonClick={confirmSubmit}>
            <ModusWcIcon name="paper_plane" size="xs" decorative />
            Submit
          </ModusWcButton>
        </div>
      </ModusWcModal>
    </TraqsperaPageBody>
  )
}

function hasDraftContent(answers: Record<string, string>): boolean {
  return Object.values(answers).some((value) => value.trim().length > 0)
}
