import type {
  EmployeeReviewerAssignment,
  PerformanceReview,
  Person,
  ReviewCycle,
} from '../types'
import { defaultReviewerAssignment, isPersonAvailable } from './reviewer'

export function buildCycleCopyName(name: string): string {
  return `${name.trim()} (copy)`
}

function resolveAssignedReviewerId(
  person: Person | undefined,
  assignment: EmployeeReviewerAssignment,
): string | undefined {
  if (assignment.type === 'custom') return assignment.customManagerId?.trim() || undefined
  if (assignment.type === 'crew_manager') return person?.managerId?.trim() || undefined
  return assignment.supervisorId?.trim() || person?.supervisorId?.trim() || undefined
}

/** Launched cycles drop `reviewerAssignments`; the reviewer lives on each review instead. */
function assignmentFromReview(
  person: Person | undefined,
  review: PerformanceReview,
): EmployeeReviewerAssignment {
  if (review.reviewerType === 'custom') {
    return { type: 'custom', customManagerId: review.managerId }
  }
  if (review.reviewerType === 'supervisor' && review.managerId !== person?.supervisorId) {
    return { type: 'supervisor', supervisorId: review.managerId }
  }
  return defaultReviewerAssignment()
}

/**
 * Draft copy of a cycle: dates cleared, unavailable participants dropped, and participants whose
 * reviewer is no longer available reset to "no supervisor". Reviews are not copied.
 */
export function buildDuplicatedCycle(
  source: ReviewCycle,
  people: Person[],
  reviews: PerformanceReview[],
  createdBy: string,
): ReviewCycle {
  const peopleById = new Map(people.map((person) => [person.id, person]))
  const sourceReviewByEmployee = new Map(
    reviews
      .filter((review) => review.cycleId === source.id)
      .map((review) => [review.employeeId, review]),
  )
  const employeeIds = source.employeeIds.filter((id) => isPersonAvailable(peopleById.get(id)))

  const reviewerAssignments: Record<string, EmployeeReviewerAssignment> = {}
  for (const employeeId of employeeIds) {
    const person = peopleById.get(employeeId)
    const review = sourceReviewByEmployee.get(employeeId)
    const assignment =
      source.reviewerAssignments?.[employeeId] ??
      (review ? assignmentFromReview(person, review) : defaultReviewerAssignment())
    const reviewerIds = [review?.managerId, resolveAssignedReviewerId(person, assignment)].filter(
      (id): id is string => Boolean(id),
    )
    if (reviewerIds.some((id) => !isPersonAvailable(peopleById.get(id)))) {
      reviewerAssignments[employeeId] = { type: 'supervisor', reviewerUnavailable: true }
    } else if (assignment.type !== 'supervisor' || assignment.supervisorId) {
      reviewerAssignments[employeeId] = { ...assignment }
    }
  }

  const {
    publishedAt: _publishedAt,
    finalApprovalCompletedAt: _finalApprovalCompletedAt,
    finalApprovalSignature: _finalApprovalSignature,
    finalApprovalSignedDate: _finalApprovalSignedDate,
    ...rest
  } = source

  return {
    ...rest,
    id: `cycle-${crypto.randomUUID().slice(0, 8)}`,
    name: buildCycleCopyName(source.name),
    status: 'draft',
    createdBy,
    startDate: '',
    dueDate: '',
    workflow: source.workflow?.map((step) => ({ ...step, deadline: '' })),
    employeeIds,
    attachedGroupIds: source.attachedGroupIds ? [...source.attachedGroupIds] : undefined,
    reviewerAssignments,
  }
}
