import { ModusWcTypography } from '@trimble-oss/moduswebcomponents-react'
import type { PerformanceReview, ReviewCycle, WorkflowStepType } from '../types'
import { formatDate } from '../utils/status'
import {
  computeCycleWorkflowStageCounts,
  cycleUsesParallelKickoff,
  getCycleWorkflowStageCards,
  getEnabledWorkflowSteps,
  WORKFLOW_REVIEW_STAGE_LABELS,
  workflowFromLegacy,
  type CycleWorkflowStageCard,
} from '../utils/workflow'

export type CycleWorkflowStageFilter = CycleWorkflowStageCard | 'all'

type CycleWorkflowStageCardsProps = {
  cycle: ReviewCycle
  reviews: PerformanceReview[]
  activeStage?: CycleWorkflowStageFilter
  onStageChange?: (stage: CycleWorkflowStageFilter) => void
}

function dueDateForStage(cycle: ReviewCycle, stage: CycleWorkflowStageCard): string | null {
  if (stage === 'complete') return null
  const workflow = cycle.workflow ?? workflowFromLegacy(cycle.includesSelfEvaluation)
  const steps = getEnabledWorkflowSteps(workflow)
  const stepType: WorkflowStepType =
    stage === 'employee_review'
      ? 'employee'
      : stage === 'manager_review'
        ? 'manager'
        : 'acknowledgement'
  const step =
    steps.find((item) => item.type === stepType) ??
    (stage === 'manager_review' ? steps.find((item) => item.type === 'rating_scale') : undefined)
  const deadline = step?.deadline?.trim()
  return deadline || null
}

const STAGE_CARD_META: Record<
  CycleWorkflowStageCard,
  { valueTone: 'primary' | 'warning' | 'danger' | 'success'; metricLabel: string }
> = {
  employee_review: { valueTone: 'warning', metricLabel: 'in employee review' },
  manager_review: { valueTone: 'warning', metricLabel: 'in manager review' },
  employee_acknowledgment: { valueTone: 'warning', metricLabel: 'awaiting acknowledgment' },
  complete: { valueTone: 'success', metricLabel: 'reviews completed' },
}

export function CycleWorkflowStageCards({
  cycle,
  reviews,
  activeStage = 'all',
  onStageChange,
}: CycleWorkflowStageCardsProps) {
  const stageCards = getCycleWorkflowStageCards(cycle)
  const counts = computeCycleWorkflowStageCounts(cycle, reviews)
  const interactive = Boolean(onStageChange)
  const totalEmployees = reviews.filter((review) => review.cycleId === cycle.id).length
  const totalSelected = interactive && activeStage === 'all'
  const totalCardClass = [
    'tq-dashboard-kpi-card',
    'tq-cycle-stage-card',
    interactive ? 'tq-dashboard-kpi-card--interactive' : '',
    totalSelected ? 'tq-cycle-stage-card--active' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const totalInner = (
    <>
      <ModusWcTypography
        hierarchy="p"
        size="xs"
        weight="semibold"
        customClass="!m-0 min-w-0 text-left"
        label="Total employees"
      />
      <div className="tq-cycle-stage-card__metric">
        <span
          className="tq-cycle-stage-card__value tq-dashboard-kpi-card__value--primary"
          aria-hidden="true"
        >
          {totalEmployees}
        </span>
        <ModusWcTypography
          hierarchy="p"
          size="xs"
          customClass="!m-0 min-w-0 text-left text-[var(--modus-wc-color-base-content-low-contrast)]"
          label="in this review"
        />
      </div>
    </>
  )

  const renderStageCard = (stage: CycleWorkflowStageCard) => {
    const meta = STAGE_CARD_META[stage]
    const value = counts[stage]
    const selected = interactive && activeStage === stage
    const stageLabel = WORKFLOW_REVIEW_STAGE_LABELS[stage]
    const dueDate = dueDateForStage(cycle, stage)
    const dueLabel = dueDate ? `Due ${formatDate(dueDate)}` : null

    const cardClass = [
      'tq-dashboard-kpi-card',
      'tq-cycle-stage-card',
      interactive ? 'tq-dashboard-kpi-card--interactive' : '',
      selected ? 'tq-cycle-stage-card--active' : '',
    ]
      .filter(Boolean)
      .join(' ')

    const inner = (
      <>
        <ModusWcTypography
          hierarchy="p"
          size="xs"
          weight="semibold"
          customClass="!m-0 min-w-0 text-left"
          label={stageLabel}
        />
        <div className="tq-cycle-stage-card__metric">
          <span
            className={`tq-cycle-stage-card__value tq-dashboard-kpi-card__value--${meta.valueTone}`}
            aria-hidden="true"
          >
            {value}
          </span>
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="!m-0 min-w-0 text-left text-[var(--modus-wc-color-base-content-low-contrast)]"
            label={meta.metricLabel}
          />
        </div>
        {dueLabel ? (
          <div className="tq-cycle-stage-card__due">
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              customClass="!m-0 min-w-0 text-left text-[var(--modus-wc-color-base-content-low-contrast)]"
              label={dueLabel}
            />
          </div>
        ) : null}
      </>
    )

    if (!interactive) {
      return (
        <article key={stage} className={cardClass}>
          {inner}
        </article>
      )
    }

    return (
      <button
        key={stage}
        type="button"
        className={cardClass}
        aria-pressed={selected}
        aria-label={
          dueLabel
            ? `${stageLabel}, ${dueLabel}, ${value} ${meta.metricLabel}`
            : `${stageLabel}, ${value} ${meta.metricLabel}`
        }
        onClick={() => onStageChange?.(selected ? 'all' : stage)}
      >
        {inner}
      </button>
    )
  }

  const parallelKickoff = cycleUsesParallelKickoff(cycle)
  const parallelStages = parallelKickoff
    ? stageCards.filter((stage) => stage === 'employee_review' || stage === 'manager_review')
    : []
  const showParallelGroup = parallelStages.length === 2
  const trailingStages = showParallelGroup
    ? stageCards.filter((stage) => stage !== 'employee_review' && stage !== 'manager_review')
    : stageCards

  return (
    <div
      className="tq-cycle-stage-cards"
      role={interactive ? 'group' : undefined}
      aria-label={interactive ? 'Filter employees by workflow stage' : undefined}
    >
      {interactive ? (
        <button
          type="button"
          className={totalCardClass}
          aria-pressed={totalSelected}
          aria-label={`Total employees, ${totalEmployees} in this review`}
          onClick={() => onStageChange?.('all')}
        >
          {totalInner}
        </button>
      ) : (
        <article className={totalCardClass}>{totalInner}</article>
      )}
      {showParallelGroup ? (
        <div className="tq-cycle-stage-cards__parallel" role="group" aria-label="Open at the same time">
          <div className="tq-cycle-stage-cards__parallel-row">
            {parallelStages.map((stage) => renderStageCard(stage))}
          </div>
        </div>
      ) : null}
      {trailingStages.map((stage) => renderStageCard(stage))}
    </div>
  )
}
