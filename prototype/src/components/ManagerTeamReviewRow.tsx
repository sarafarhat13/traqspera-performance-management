import {
  ModusWcAvatar,
  ModusWcButton,
  ModusWcIcon,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import type { PerformanceReview, Person, ReviewCycle } from '../types'
import { formatDate } from '../utils/status'
import {
  formatReviewProcessText,
  getCurrentStageDeadline,
  hasManagerReviewDraft,
} from '../utils/workflow'
import { ReviewOverallRatingInline } from './ReviewOverallRating'
import { formatEmployeeNameWithCode } from '../utils/employeeCode'
import { ManagerReviewStatusBadge } from './ManagerReviewStatusBadge'
import { ReturnReviewToEmployeeAction } from './ReturnReviewToEmployeeAction'

function employeeInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

type ManagerTeamReviewRowProps = {
  review: PerformanceReview
  employee?: Person
  cycle?: ReviewCycle
  templateName: string
  onStartReview?: () => void
  onDetails: () => void
}

export function ManagerTeamReviewRow({
  review,
  employee,
  cycle,
  templateName,
  onStartReview,
  onDetails,
}: ManagerTeamReviewRowProps) {
  const dueDate = cycle ? getCurrentStageDeadline(cycle, review) : undefined
  const processLabel = formatReviewProcessText(cycle, review)
  const completedAt = review.acknowledgement?.completedAt ?? review.managerReview?.completedAt
  const hasDraft = hasManagerReviewDraft(review)

  return (
    <div className="tq-manager-review-row">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <ModusWcAvatar
          imgSrc={employee ? `https://i.pravatar.cc/96?u=${encodeURIComponent(employee.id)}` : undefined}
          initials={employeeInitials(employee?.name ?? 'EE')}
          size="md"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <ModusWcTypography
              hierarchy="p"
              size="md"
              weight="semibold"
              customClass="!m-0"
              label={
                employee
                  ? formatEmployeeNameWithCode(employee.name, employee.id)
                  : 'Employee'
              }
            />
            <ManagerReviewStatusBadge status={review.status} cycle={cycle} review={review} />
          </div>
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
            label={`${employee?.title ?? 'Employee'} • ${templateName}`}
          />
          {cycle ? <ReviewOverallRatingInline cycle={cycle} review={review} /> : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {dueDate && (
              <div className="flex items-center gap-1">
                <ModusWcIcon name="calendar" size="xs" decorative />
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={`Due: ${formatDate(dueDate)}`}
                />
              </div>
            )}
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
              label={processLabel}
            />
            {hasDraft && review.managerReview?.savedAt && (
              <div className="flex items-center gap-1">
                <ModusWcIcon name="document" size="xs" decorative />
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={`Draft saved: ${formatDate(review.managerReview.savedAt)}`}
                />
              </div>
            )}
            {review.status === 'completed' && completedAt && (
              <div className="flex items-center gap-1">
                <ModusWcIcon name="check_circle" size="xs" decorative />
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={`Completed: ${formatDate(completedAt)}`}
                />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {onStartReview && (
          <ModusWcButton variant="filled" color="primary" size="sm" onButtonClick={onStartReview}>
            <ModusWcIcon name="pencil" size="xs" decorative />
            {hasDraft ? 'Continue review' : 'Start Review'}
          </ModusWcButton>
        )}
        <ReturnReviewToEmployeeAction reviewId={review.id} />
        {!onStartReview && (
          <ModusWcButton variant="outlined" color="tertiary" size="sm" onButtonClick={onDetails}>
            <ModusWcIcon name="visibility_on" size="xs" decorative />
            View review
          </ModusWcButton>
        )}
      </div>
    </div>
  )
}
