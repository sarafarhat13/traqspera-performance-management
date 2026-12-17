import type {
  EmploymentStatus,
  Person,
  PerformanceReview,
  Question,
  ReviewCycle,
  ReviewEmployeeGroup,
  ReviewTemplate,
  RatingScaleConfig,
  SupportingDocumentAttachment,
  WorkflowStep,
  WorkflowStepType,
} from '../types'
import {
  createDefaultWorkflowSteps,
  cycleIncludesRatingScale,
  MANAGER_OVERALL_RATING_KEY,
  workflowFromLegacy,
} from '../utils/workflow'

function workflowWithDeadlines(
  steps: WorkflowStep[],
  deadlines: Partial<Record<WorkflowStepType, string>>,
): WorkflowStep[] {
  return steps.map((step) => ({
    ...step,
    deadline: deadlines[step.type] ?? step.deadline,
  }))
}

export const DEFAULT_RATING_SCALE: RatingScaleConfig = {
  min: 1,
  max: 5,
  labels: ['Unsatisfactory', 'Needs improvement', 'Meets expectations', 'Exceeds expectations', 'Outstanding'],
}

const defaultRatingScale = DEFAULT_RATING_SCALE

/** Demo overall rating (3–5) when seed manager answers omit the stored rating key. */
function demoOverallRatingForEmployee(employeeId: string): number {
  const digits = employeeId.match(/\d+/g)
  const n = digits ? Number(digits[digits.length - 1]) : 0
  return 3 + (n % 3)
}

function withDemoOverallRating(
  answers: Record<string, string>,
  employeeId: string,
): Record<string, string> {
  if (answers[MANAGER_OVERALL_RATING_KEY]) return answers
  return {
    ...answers,
    [MANAGER_OVERALL_RATING_KEY]: String(demoOverallRatingForEmployee(employeeId)),
  }
}

export function enrichReviewsWithOverallRatings(
  reviews: PerformanceReview[],
  cycles: ReviewCycle[],
): PerformanceReview[] {
  const cycleById = new Map(cycles.map((cycle) => [cycle.id, cycle]))

  return reviews.map((review) => {
    const managerReview = review.managerReview
    if (!managerReview?.completedAt || !managerReview.answers) return review

    const cycle = cycleById.get(review.cycleId)
    if (!cycle || !cycleIncludesRatingScale(cycle)) return review

    if (managerReview.answers[MANAGER_OVERALL_RATING_KEY]) return review

    return {
      ...review,
      managerReview: {
        ...managerReview,
        answers: withDemoOverallRating(managerReview.answers, review.employeeId),
      },
    }
  })
}

const annualQuestions: Question[] = [
  { id: 'q1', label: 'What were your key accomplishments this period?', required: true, weight: 25, order: 1, type: 'textarea' },
  { id: 'q2', label: 'Which goals did you not meet, and why?', required: true, weight: 25, order: 2, type: 'textarea' },
  { id: 'q3', label: 'How did you collaborate across teams?', required: false, weight: 15, order: 3, type: 'textarea' },
  { id: 'q4', label: 'What skills would you like to develop next?', required: true, weight: 35, order: 4, type: 'textarea' },
]

const newHireCheckInQuestions: Question[] = [
  {
    id: 'nh1',
    label: 'How are you settling into your role and team?',
    required: true,
    weight: 25,
    order: 1,
    type: 'textarea',
  },
  {
    id: 'nh2',
    label: 'What tools, training, or resources do you need right now?',
    required: true,
    weight: 25,
    order: 2,
    type: 'textarea',
  },
  {
    id: 'nh3',
    label: 'What questions do you have about role expectations or company culture?',
    required: true,
    weight: 25,
    order: 3,
    type: 'textarea',
  },
  {
    id: 'nh4',
    label: 'What would make your first month more successful?',
    required: true,
    weight: 25,
    order: 4,
    type: 'textarea',
  },
]

const ninetyDayQuestions: Question[] = [
  {
    id: '90d1',
    label: 'What are your key accomplishments in your first 90 days?',
    required: true,
    weight: 20,
    order: 1,
    type: 'textarea',
  },
  {
    id: '90d2',
    label: 'Which onboarding goals are on track, and which need adjustment?',
    required: true,
    weight: 20,
    order: 2,
    type: 'textarea',
  },
  {
    id: '90d3',
    label: 'What skills or knowledge would help you perform at the next level?',
    required: true,
    weight: 20,
    order: 3,
    type: 'textarea',
  },
  {
    id: '90d4',
    label: 'How effective is collaboration with your manager and teammates?',
    required: true,
    weight: 20,
    order: 4,
    type: 'textarea',
  },
  {
    id: '90d5',
    label: 'What support do you need for the next phase of your role?',
    required: true,
    weight: 20,
    order: 5,
    type: 'textarea',
  },
]

export const DEPRECATED_TEMPLATE_IDS = ['tpl-goals'] as const

export const seedTemplates: ReviewTemplate[] = [
  {
    id: 'tpl-annual',
    name: 'Annual Performance Review',
    description: 'Standard year-end review with accomplishments, goals, and development focus.',
    questions: annualQuestions,
    createdBy: 'Hannah Reed',
    createdAt: '2024-02-10',
    lifecycleStatus: 'published',
    isArchived: false,
    updatedAt: '2024-02-10',
  },
  {
    id: 'tpl-new-hire',
    name: 'New Hire Check-In',
    description: 'Early onboarding conversation to support new employees in their first weeks.',
    questions: newHireCheckInQuestions,
    isPrebuilt: true,
    createdBy: 'Traqspera',
    createdAt: '2023-06-01',
    lifecycleStatus: 'draft',
    isArchived: false,
    updatedAt: '2023-06-01',
  },
  {
    id: 'tpl-90-days',
    name: '90 Days at Work',
    description: 'Structured check-in at the 90-day mark to review progress, goals, and support needs.',
    questions: ninetyDayQuestions,
    isPrebuilt: true,
    createdBy: 'Traqspera',
    createdAt: '2023-06-01',
    lifecycleStatus: 'published',
    isArchived: false,
    updatedAt: '2023-06-01',
  },
]

function assignPersonUnion(person: Omit<Person, 'union' | 'wageCode'>): string {
  if (person.role !== 'employee') return 'Non-union'
  if (
    person.department === 'Operations' &&
    ['Field Coordinator', 'Logistics Specialist', 'Site Supervisor', 'Safety Officer'].includes(
      person.title,
    )
  ) {
    return 'CUPE'
  }
  if (
    person.department === 'Finance' &&
    ['Accounts Payable Clerk', 'Payroll Specialist'].includes(person.title)
  ) {
    return 'CSU'
  }
  if (person.department === 'Information Technology' && person.title === 'Help Desk Technician') {
    return 'IBEW'
  }
  return 'Non-union'
}

const UNION_WAGE_CODES: Record<string, Record<string, string>> = {
  CUPE: {
    'Field Coordinator': 'CUPE-H1',
    'Logistics Specialist': 'CUPE-H1',
    'Safety Officer': 'CUPE-H2',
    'Site Supervisor': 'CUPE-H3',
  },
  CSU: {
    'Accounts Payable Clerk': 'CSU-H1',
    'Payroll Specialist': 'CSU-H2',
  },
  IBEW: {
    'Help Desk Technician': 'IBEW-H1',
  },
}

const DEPARTMENT_SALARY_CODES: Record<string, string> = {
  Operations: 'SAL-OPS',
  Finance: 'SAL-FIN',
  'Information Technology': 'SAL-IT',
  Sales: 'SAL-SLS',
  'Human Resources': 'SAL-HR',
}

function assignPersonWageCode(person: Omit<Person, 'union' | 'wageCode'>, union: string): string {
  if (person.role !== 'employee') return 'SAL-MGT'
  const unionCode = UNION_WAGE_CODES[union]?.[person.title]
  if (unionCode) return unionCode
  return DEPARTMENT_SALARY_CODES[person.department] ?? 'SAL-GEN'
}

const BULK_EMPLOYEE_PROFILES: Omit<Person, 'union' | 'wageCode' | 'id' | 'name' | 'role'>[] = [
  { department: 'Operations', costCenter: 'CC-100', title: 'Field Coordinator', managerId: 'mgr-1' },
  { department: 'Operations', costCenter: 'CC-150', title: 'Logistics Specialist', managerId: 'mgr-1' },
  { department: 'Operations', costCenter: 'CC-100', title: 'Project Analyst', managerId: 'mgr-1' },
  { department: 'Operations', costCenter: 'CC-150', title: 'Scheduling Coordinator', managerId: 'mgr-1' },
  { department: 'Finance', costCenter: 'CC-200', title: 'Staff Accountant', managerId: 'mgr-2' },
  { department: 'Finance', costCenter: 'CC-250', title: 'Financial Analyst', managerId: 'mgr-2' },
  { department: 'Finance', costCenter: 'CC-200', title: 'Accounts Payable Clerk', managerId: 'mgr-2' },
  { department: 'Finance', costCenter: 'CC-250', title: 'Budget Analyst', managerId: 'mgr-2' },
  { department: 'Information Technology', costCenter: 'CC-400', title: 'Software Engineer', managerId: 'mgr-3' },
  { department: 'Information Technology', costCenter: 'CC-450', title: 'Systems Administrator', managerId: 'mgr-3' },
  { department: 'Information Technology', costCenter: 'CC-400', title: 'Business Analyst', managerId: 'mgr-3' },
  { department: 'Information Technology', costCenter: 'CC-400', title: 'Help Desk Technician', managerId: 'mgr-3' },
  { department: 'Sales', costCenter: 'CC-500', title: 'Account Executive', managerId: 'mgr-1' },
  { department: 'Sales', costCenter: 'CC-550', title: 'Sales Coordinator', managerId: 'mgr-1' },
  { department: 'Human Resources', costCenter: 'CC-300', title: 'Benefits Coordinator', managerId: 'mgr-2' },
  { department: 'Human Resources', costCenter: 'CC-300', title: 'Recruiting Specialist', managerId: 'mgr-2' },
]

const BULK_FIRST_NAMES = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Quinn', 'Avery', 'Cameron', 'Drew',
  'Hayden', 'Jamie', 'Kendall', 'Logan', 'Parker', 'Reese', 'Sage', 'Skyler', 'Terry', 'Blake',
  'Dana', 'Ellis', 'Finley', 'Harper', 'Jesse', 'Kai', 'Lane', 'Micah', 'Noel', 'Remy',
]

const BULK_LAST_NAMES = [
  'Anderson', 'Baker', 'Campbell', 'Diaz', 'Edwards', 'Fisher', 'Garcia', 'Hayes', 'Ingram', 'Jensen',
  'Keller', 'Lopez', 'Mitchell', 'Nguyen', 'Owens', 'Price', 'Reed', 'Stewart', 'Turner', 'Vasquez',
  'Walker', 'Young', 'Zimmerman', 'Bennett', 'Cooper', 'Dixon', 'Evans', 'Foster', 'Gray', 'Hughes',
]

/** Not in any review group or active/draft cycle — powers the Review Groups unassigned panel. */
export const UNASSIGNED_DEMO_EMPLOYEE_IDS = [
  'emp-51',
  'emp-52',
  'emp-53',
  'emp-54',
  'emp-55',
  'emp-56',
  'emp-57',
  'emp-58',
  'emp-59',
  'emp-60',
  'emp-61',
  'emp-62',
  'emp-63',
] as const

const UNASSIGNED_DEMO_EMPLOYEES: Omit<Person, 'union' | 'wageCode'>[] = [
  {
    id: 'emp-51',
    name: 'Priya Sharma',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Quality Inspector',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-52',
    name: 'Marcus Bell',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Payroll Analyst',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-53',
    name: 'Elena Vasquez',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'Data Analyst',
    managerId: 'mgr-3',
  },
  {
    id: 'emp-54',
    name: "Tyler O'Neill",
    role: 'employee',
    department: 'Sales',
    costCenter: 'CC-500',
    title: 'Inside Sales Representative',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-55',
    name: 'Hannah Kim',
    role: 'employee',
    department: 'Human Resources',
    costCenter: 'CC-300',
    title: 'HR Coordinator',
    managerId: 'mgr-2',
  },
]

/** Beyond bulk-generated roster (emp-21–55); not on active/draft cycles or review groups. */
const EXTRA_UNASSIGNED_DEMO_EMPLOYEES: Omit<Person, 'union' | 'wageCode'>[] = [
  /** Demo roster entry: no supervisor on file (see post-map clear on emp-56). */
  {
    id: 'emp-56',
    name: 'Noah Patterson',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-150',
    title: 'Warehouse Associate',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-57',
    name: 'Sofia Delgado',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-250',
    title: 'Staff Accountant',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-58',
    name: 'Liam Okonkwo',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-450',
    title: 'Network Technician',
    managerId: 'mgr-3',
  },
  {
    id: 'emp-59',
    name: 'Chloe Nguyen',
    role: 'employee',
    department: 'Sales',
    costCenter: 'CC-550',
    title: 'Business Development Rep',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-60',
    name: 'Omar Haddad',
    role: 'employee',
    department: 'Human Resources',
    costCenter: 'CC-300',
    title: 'HR Generalist',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-61',
    name: 'Isabella Rossi',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Dispatcher',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-62',
    name: 'Devon Clarke',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Accounts Receivable Clerk',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-63',
    name: 'Yuki Tanaka',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'QA Analyst',
    managerId: 'mgr-3',
  },
]

function generateAdditionalEmployees(): Omit<Person, 'union' | 'wageCode'>[] {
  return Array.from({ length: 35 }, (_, index) => {
    const id = index + 21
    const profile = BULK_EMPLOYEE_PROFILES[index % BULK_EMPLOYEE_PROFILES.length]
    const first = BULK_FIRST_NAMES[index % BULK_FIRST_NAMES.length]
    const last = BULK_LAST_NAMES[index % BULK_LAST_NAMES.length]
    return {
      id: `emp-${id}`,
      name: `${first} ${last}`,
      role: 'employee',
      ...profile,
    }
  })
}

const UNASSIGNED_DEMO_BY_ID = new Map(UNASSIGNED_DEMO_EMPLOYEES.map((person) => [person.id, person]))

const ADDITIONAL_EMPLOYEES = generateAdditionalEmployees().map((person) => {
  const unassignedDemo = UNASSIGNED_DEMO_BY_ID.get(person.id)
  if (unassignedDemo) return unassignedDemo

  // Demo: keep each manager dashboard (Team Reviews) at 15+ direct-report reviews.
  if (person.id === 'emp-21' || person.id === 'emp-22' || person.id === 'emp-23') {
    return {
      ...person,
      department: 'Information Technology',
      costCenter: 'CC-450',
      title: 'Software Engineer',
      managerId: 'mgr-3',
    }
  }
  return person
})

const CYCLE_2025_EMPLOYEE_IDS = Array.from({ length: 50 }, (_, index) => `emp-${index + 1}`)

/** Mike Chen (mgr-1) direct reports used for rich manager-dashboard demo data. */
const MGR1_CORE_TEAM_EMPLOYEE_IDS = [
  'emp-1',
  'emp-2',
  'emp-3',
  'emp-4',
  'emp-5',
  'emp-6',
  'emp-7',
  'emp-16',
  'emp-17',
  'emp-18',
] as const

/**
 * Primary 2025 review status shown on Mike Chen's manager dashboard (one row per direct report;
 * highest-priority review across cycles wins — keep older cycle reviews completed when needed).
 */
const MGR1_2025_DASHBOARD_STATUS: Partial<Record<string, PerformanceReview['status']>> = {
  'emp-1': 'manager_pending',
  'emp-2': 'manager_pending',
  'emp-4': 'acknowledgement_pending',
  'emp-5': 'manager_pending',
  'emp-6': 'not_started',
  'emp-7': 'manager_pending',
  'emp-3': 'acknowledgement_pending',
  'emp-16': 'completed',
  'emp-17': 'acknowledgement_pending',
  'emp-18': 'acknowledgement_pending',
  'emp-24': 'completed',
  'emp-25': 'not_started',
  'emp-30': 'completed',
  'emp-31': 'not_started',
}

function create2025AnnualReviews(people: Person[]): PerformanceReview[] {
  const statusPlan: PerformanceReview['status'][] = [
    ...Array(12).fill('completed'),
    ...Array(8).fill('not_started'),
    ...Array(10).fill('self_eval_pending'),
    ...Array(11).fill('manager_pending'),
    ...Array(9).fill('acknowledgement_pending'),
  ]

  const sampleSelfEval = {
    answers: {
      q1: 'Delivered strong results against annual goals and team priorities.',
      q2: 'One cross-functional initiative slipped due to resource constraints.',
      q3: 'Collaborated regularly with peer teams and stakeholders.',
      q4: 'Focused on leadership and technical skills for the next year.',
    },
    completedAt: '2025-10-20T14:00:00Z',
  }

  const sampleManagerReview = {
    answers: {
      q1: 'Consistently met expectations with reliable follow-through.',
      q2: 'Should prioritize the delayed initiative in the next quarter.',
      q3: 'Effective partner across departments.',
      q4: 'Support development goals discussed in the review.',
    },
    completedAt: '2025-11-05T16:00:00Z',
  }

  return CYCLE_2025_EMPLOYEE_IDS.map((employeeId, index) => {
    const person = people.find((entry) => entry.id === employeeId)
    let status = statusPlan[index]
    const mgr1Status = MGR1_2025_DASHBOARD_STATUS[employeeId]
    if (mgr1Status) {
      status = mgr1Status
    }
    // cycle-2025 uses parallel kickoff, where "waiting on the manager" is parallel_review_pending.
    if (status === 'manager_pending') {
      status = 'parallel_review_pending'
    }
    const review: PerformanceReview = {
      id: `rev-2025-${String(index + 1).padStart(2, '0')}`,
      cycleId: 'cycle-2025',
      employeeId,
      managerId: person?.managerId ?? 'mgr-1',
      status,
    }

    if (
      status === 'parallel_review_pending' ||
      status === 'acknowledgement_pending' ||
      status === 'completed' ||
      status === 'self_eval_pending'
    ) {
      review.selfEval = sampleSelfEval
    }

    if (status === 'acknowledgement_pending' || status === 'completed') {
      review.managerReview = sampleManagerReview
    }

    if (status === 'completed') {
      review.acknowledgement = {
        acknowledged: true,
        completedAt: '2025-11-18T10:00:00Z',
      }
    }

    return review
  })
}

const SEED_PEOPLE_BASE: Omit<Person, 'union' | 'wageCode'>[] = [
  {
    id: 'hr-1',
    name: 'Hannah Reed',
    role: 'hr_admin',
    department: 'Human Resources',
    costCenter: 'CC-300',
    title: 'HR Specialist',
  },
  {
    id: 'mgr-1',
    name: 'Mike Chen',
    role: 'manager',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Operations Manager',
    managerId: 'sup-1',
  },
  {
    id: 'mgr-2',
    name: 'Lisa Wong',
    role: 'manager',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Finance Director',
  },
  {
    id: 'mgr-3',
    name: 'James Rivera',
    role: 'manager',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'IT Director',
  },
  {
    id: 'sup-1',
    name: 'Greg Thompson',
    role: 'manager',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Field Operations Supervisor',
  },
  {
    id: 'sup-2',
    name: 'Paul Gibson',
    role: 'manager',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Yard Supervisor',
    employmentStatus: 'terminated',
  },
  // Operations — Mike Chen
  {
    id: 'emp-1',
    name: 'Jane Alvarez',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Field Coordinator',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-2',
    name: 'David Park',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Project Analyst',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-4',
    name: 'Carlos Mendez',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Logistics Specialist',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-5',
    name: 'Emily Tran',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-150',
    title: 'Scheduling Coordinator',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-6',
    name: 'Robert Kim',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-150',
    title: 'Site Supervisor',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-7',
    name: 'Aisha Johnson',
    role: 'employee',
    department: 'Operations',
    costCenter: 'CC-100',
    title: 'Safety Officer',
    managerId: 'mgr-1',
  },
  // Finance — Lisa Wong & cross-team under Mike
  {
    id: 'emp-3',
    name: 'Sarah Miller',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Staff Accountant',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-8',
    name: 'Thomas Wright',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Financial Analyst',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-9',
    name: 'Nina Patel',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-200',
    title: 'Accounts Payable Clerk',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-10',
    name: 'Marcus Lee',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-250',
    title: 'Budget Analyst',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-11',
    name: 'Olivia Brooks',
    role: 'employee',
    department: 'Finance',
    costCenter: 'CC-250',
    title: 'Payroll Specialist',
    managerId: 'mgr-2',
  },
  // Information Technology — James Rivera
  {
    id: 'emp-12',
    name: "Kevin O'Brien",
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'Software Engineer',
    managerId: 'mgr-3',
  },
  {
    id: 'emp-13',
    name: 'Priya Sharma',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'Systems Administrator',
    managerId: 'mgr-3',
  },
  {
    id: 'emp-14',
    name: 'Daniel Foster',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-450',
    title: 'Business Analyst',
    managerId: 'mgr-3',
  },
  {
    id: 'emp-15',
    name: 'Rachel Green',
    role: 'employee',
    department: 'Information Technology',
    costCenter: 'CC-400',
    title: 'Help Desk Technician',
    managerId: 'mgr-3',
  },
  // Sales
  {
    id: 'emp-16',
    name: 'Jason Coleman',
    role: 'employee',
    department: 'Sales',
    costCenter: 'CC-500',
    title: 'Account Executive',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-17',
    name: 'Megan Sullivan',
    role: 'employee',
    department: 'Sales',
    costCenter: 'CC-500',
    title: 'Sales Coordinator',
    managerId: 'mgr-1',
  },
  {
    id: 'emp-18',
    name: 'Andre Williams',
    role: 'employee',
    department: 'Sales',
    costCenter: 'CC-550',
    title: 'Regional Sales Manager',
    managerId: 'mgr-1',
  },
  // Human Resources
  {
    id: 'emp-19',
    name: 'Grace Huang',
    role: 'employee',
    department: 'Human Resources',
    costCenter: 'CC-300',
    title: 'Benefits Coordinator',
    managerId: 'mgr-2',
  },
  {
    id: 'emp-20',
    name: 'Ethan Moore',
    role: 'employee',
    department: 'Human Resources',
    costCenter: 'CC-300',
    title: 'Recruiting Specialist',
    managerId: 'mgr-2',
  },
  ...ADDITIONAL_EMPLOYEES,
  ...EXTRA_UNASSIGNED_DEMO_EMPLOYEES,
]

function defaultSupervisorId(person: Omit<Person, 'union' | 'wageCode'>): string | undefined {
  if (person.role !== 'employee' || !person.managerId) return undefined
  if (person.managerId === 'mgr-1') return 'sup-1'
  return 'mgr-1'
}

/** Participants of the 2025 Annual Review who are no longer active — dropped when the cycle is duplicated. */
const DEMO_EMPLOYMENT_STATUS: Partial<Record<string, EmploymentStatus>> = {
  'emp-46': 'inactive',
  'emp-47': 'terminated',
  'emp-48': 'deceased',
}

/** Terminated supervisor; duplicating a cycle resets these employees to "no supervisor". */
const DEMO_UNAVAILABLE_SUPERVISOR_ID = 'sup-2'
const DEMO_UNAVAILABLE_SUPERVISOR_EMPLOYEE_IDS = ['emp-44', 'emp-45']

export const seedPeople: Person[] = SEED_PEOPLE_BASE.map((person) => {
  const union = assignPersonUnion(person)
  return {
    ...person,
    union,
    wageCode: assignPersonWageCode(person, union),
    supervisorId:
      person.supervisorId ??
      (person.role === 'employee' ? defaultSupervisorId(person) : undefined),
  }
})
  .map((person) => (person.id === 'emp-56' ? { ...person, supervisorId: undefined } : person))
  .map((person) => {
    const employmentStatus = DEMO_EMPLOYMENT_STATUS[person.id]
    const withStatus = employmentStatus ? { ...person, employmentStatus } : person
    return DEMO_UNAVAILABLE_SUPERVISOR_EMPLOYEE_IDS.includes(person.id)
      ? { ...withStatus, supervisorId: DEMO_UNAVAILABLE_SUPERVISOR_ID }
      : withStatus
  })

/** Employee with no supervisor on file — used in launch-cycle participant demos. */
export const DEMO_EMPLOYEE_NO_SUPERVISOR_ID = 'emp-56'

export const seedReviewGroups: ReviewEmployeeGroup[] = [
  {
    id: 'rgrp-mgr1-core',
    name: 'Mike Chen — Core Team',
    description: 'Direct reports used for field operations reviews',
    memberIds: [...MGR1_CORE_TEAM_EMPLOYEE_IDS],
    defaultReviewerAssignment: { type: 'supervisor' },
    createdBy: 'HR Admin',
    createdAt: '2025-01-10',
  },
  {
    id: 'rgrp-electrical-north',
    name: 'Electrical — North Region',
    description: 'Northern electrical crew cohort',
    memberIds: ['emp-1', 'emp-2', 'emp-3', 'emp-8', 'emp-9'],
    defaultReviewerAssignment: { type: 'supervisor' },
    createdBy: 'HR Admin',
    createdAt: '2025-02-01',
  },
  {
    id: 'rgrp-project-beta',
    name: 'Project Beta',
    description: 'Cross-functional project team',
    memberIds: ['emp-4', 'emp-5', 'emp-10', 'emp-11'],
    defaultReviewerAssignment: { type: 'custom', customManagerId: 'mgr-2' },
    createdBy: 'HR Admin',
    createdAt: '2025-02-15',
  },
]

/** Aisha Johnson's 2025 self-evaluation files, which the manager can download while reviewing. */
const AISHA_SUPPORTING_DOCUMENTS: SupportingDocumentAttachment[] = [
  {
    id: 'doc-aisha-safety',
    fileName: 'Q4-Safety-Stand-Down-Summary.pdf',
    sizeBytes: 482_304,
    mimeType: 'application/pdf',
    uploadedAt: '2025-10-20T13:40:00Z',
  },
  {
    id: 'doc-aisha-cert',
    fileName: 'OSHA-30-Certificate.pdf',
    sizeBytes: 216_064,
    mimeType: 'application/pdf',
    uploadedAt: '2025-10-20T13:42:00Z',
  },
  {
    id: 'doc-aisha-audit',
    fileName: 'Audit-Findings-Tracker.xlsx',
    sizeBytes: 58_880,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    uploadedAt: '2025-10-20T13:45:00Z',
  },
]

const cycle2025Reviews = create2025AnnualReviews(seedPeople).map((review) => {
  if (review.employeeId === 'emp-7' && review.cycleId === 'cycle-2025' && review.selfEval) {
    return {
      ...review,
      selfEval: { ...review.selfEval, supportingDocuments: AISHA_SUPPORTING_DOCUMENTS },
    }
  }
  if (review.employeeId !== 'emp-3' || review.cycleId !== 'cycle-2025') return review
  return {
    ...review,
    status: 'acknowledgement_pending' as const,
    selfEval: {
      answers: {
        q1: 'Closed monthly close on time each quarter and improved variance reporting for operations.',
        q2: 'One reconciliation backlog item carried over; recovery plan shared with manager.',
        q3: 'Partnered with operations and HR on cost-center reporting.',
        q4: 'Pursuing CPA study hours and advanced Excel coursework.',
      },
      completedAt: '2025-10-18T10:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Reliable accounting support with strong attention to detail on close activities.',
        q2: 'Backlog item is tracked; expect clearance early next quarter.',
        q3: 'Effective cross-functional communication with operations.',
        q4: 'Encourage continued CPA progress and training goals.',
      },
      completedAt: '2025-11-08T14:30:00Z',
    },
  }
})

/** My Performance walkthrough — completed, in-progress self-eval or acceptance, and not started (pinned on load). */
export const MY_PERFORMANCE_WALKTHROUGH_EMPLOYEE_IDS = ['emp-3', 'hr-1'] as const

const MY_PERFORMANCE_WALKTHROUGH_EMPLOYEE_ID_SET = new Set<string>(MY_PERFORMANCE_WALKTHROUGH_EMPLOYEE_IDS)

export function isMyPerformanceWalkthroughEmployee(employeeId: string): boolean {
  return MY_PERFORMANCE_WALKTHROUGH_EMPLOYEE_ID_SET.has(employeeId)
}

export function isMyPerformanceWalkthroughReview(reviewId: string): boolean {
  return reviewId.startsWith('rev-walk-')
}

type WalkthroughCopy = {
  employeeId: string
  managerId: string
  signatureName: string
  completedSelf: Record<string, string>
  completedManager: Record<string, string>
  pendingSelf: Record<string, string>
  pendingManager: Record<string, string>
  acceptanceComment: string
  /** Active-cycle sample: employee self-eval due vs. ready for acceptance. */
  activeCycleSample?: 'self_eval_pending' | 'acknowledgement_pending'
  /** When set with `self_eval_pending`, shows a returned review with manager/HR feedback. */
  activeReturnedSelfEvalNote?: string
  /** When false, only completed + active-cycle samples are shown (clearer My Performance demo). */
  includeNotStartedSample?: boolean
  /** Extra 90-day check-in ready for employee acceptance (manager review complete). */
  includeAcknowledgementSample?: boolean
  acknowledgementManagerAnswers?: Record<string, string>
  completedSelfDocuments?: SupportingDocumentAttachment[]
  completedManagerDocuments?: SupportingDocumentAttachment[]
}

function createMyPerformanceWalkthroughReviews(copy: WalkthroughCopy): PerformanceReview[] {
  const token = copy.employeeId.replace(/-/g, '')
  const activeSample = copy.activeCycleSample ?? 'acknowledgement_pending'
  const activeCycleReview: PerformanceReview =
    activeSample === 'self_eval_pending'
      ? {
          id: `rev-walk-${token}-2025`,
          cycleId: 'cycle-2025',
          employeeId: copy.employeeId,
          managerId: copy.managerId,
          status: 'self_eval_pending',
          ...(copy.activeReturnedSelfEvalNote
            ? {
                selfEval: {
                  answers: copy.pendingSelf,
                },
                returnedToEmployee: {
                  returnedAt: '2025-11-12T16:00:00Z',
                  returnedByPersonId: copy.managerId,
                  note: copy.activeReturnedSelfEvalNote,
                },
              }
            : {}),
        }
      : {
          id: `rev-walk-${token}-2025`,
          cycleId: 'cycle-2025',
          employeeId: copy.employeeId,
          managerId: copy.managerId,
          status: 'acknowledgement_pending',
          selfEval: {
            answers: copy.pendingSelf,
            completedAt: '2025-10-18T10:00:00Z',
          },
          managerReview: {
            answers: copy.pendingManager,
            completedAt: '2025-11-08T14:30:00Z',
          },
        }

  return [
    {
      id: `rev-walk-${token}-2024`,
      cycleId: 'cycle-2024',
      employeeId: copy.employeeId,
      managerId: copy.managerId,
      status: 'completed',
      selfEval: {
        answers: copy.completedSelf,
        completedAt: '2024-02-11T10:00:00Z',
        ...(copy.completedSelfDocuments ? { supportingDocuments: copy.completedSelfDocuments } : {}),
      },
      managerReview: {
        answers: copy.completedManager,
        completedAt: '2024-02-26T14:00:00Z',
        ...(copy.completedManagerDocuments
          ? { supportingDocuments: copy.completedManagerDocuments }
          : {}),
      },
      acknowledgement: {
        acknowledged: true,
        completedAt: '2024-03-02T09:00:00Z',
        decision: 'agree',
        comment: copy.acceptanceComment,
        signature: copy.signatureName,
        signedDate: '2024-03-02',
      },
    },
    activeCycleReview,
    ...(copy.includeNotStartedSample !== false
      ? [
          {
            id: `rev-walk-${token}-90day`,
            cycleId: 'cycle-90-days',
            employeeId: copy.employeeId,
            managerId: copy.managerId,
            status: 'not_started' as const,
          },
        ]
      : []),
    ...(copy.includeAcknowledgementSample
      ? [
          {
            id: `rev-walk-${token}-90day-ack`,
            cycleId: 'cycle-90-days',
            employeeId: copy.employeeId,
            managerId: copy.managerId,
            status: 'acknowledgement_pending' as const,
            managerReview: {
              answers: copy.acknowledgementManagerAnswers ?? {
                '90d1': 'Strong start on HR program communications and cycle coordination.',
                '90d2': 'Onboarding goals are on track; one reporting dashboard item in progress.',
                '90d3': 'Continue building HR analytics and change-management skills.',
                '90d4': 'Effective collaboration with finance and operations partners.',
                '90d5': 'Support for advanced analytics training and manager enablement time.',
              },
              completedAt: '2025-10-22T14:00:00Z',
            },
          },
        ]
      : []),
  ]
}

export const myPerformanceWalkthroughReviews: PerformanceReview[] = [
  ...createMyPerformanceWalkthroughReviews({
    employeeId: 'emp-3',
    managerId: 'mgr-1',
    signatureName: 'Sarah Miller',
    completedSelf: {
      q1: 'Closed monthly close on time each quarter.',
      q2: 'One reconciliation backlog item carried over.',
      q3: 'Partnered with operations on cost reporting.',
      q4: 'Pursuing CPA study hours.',
    },
    completedManager: {
      q1: 'Reliable accounting support for the operations team.',
      q2: 'Backlog item tracked with clear owners.',
      q3: 'Strong cross-functional communication.',
      q4: 'Encourage CPA progress.',
    },
    pendingSelf: {
      q1: 'Closed monthly close on time each quarter and improved variance reporting for operations.',
      q2: 'One reconciliation backlog item carried over; recovery plan shared with manager.',
      q3: 'Partnered with operations and HR on cost-center reporting.',
      q4: 'Pursuing CPA study hours and advanced Excel coursework.',
    },
    pendingManager: {
      q1: 'Reliable accounting support with strong attention to detail on close activities.',
      q2: 'Backlog item is tracked; expect clearance early next quarter.',
      q3: 'Effective cross-functional communication with operations.',
      q4: 'Encourage continued CPA progress and training goals.',
    },
    acceptanceComment: 'Discussed ratings and development goals with Mike; aligned on CPA study plan.',
    completedSelfDocuments: [
      {
        id: 'doc-walk-emp3-2024-close',
        fileName: 'Quarterly-Close-Checklist.pdf',
        sizeBytes: 198_656,
        mimeType: 'application/pdf',
        uploadedAt: '2024-02-11T09:40:00Z',
      },
    ],
  }),
  ...createMyPerformanceWalkthroughReviews({
    employeeId: 'hr-1',
    managerId: 'mgr-2',
    activeCycleSample: 'self_eval_pending',
    activeReturnedSelfEvalNote:
      'Please add more detail on question 2 (goals not met) and question 4 (development focus). Include the timeline for the acknowledgment dashboard iteration and your HR analytics training plan so we can align before manager review.',
    includeNotStartedSample: false,
    includeAcknowledgementSample: true,
    acknowledgementManagerAnswers: {
      '90d1': 'Delivered timely policy updates and supported two division rollouts in the first quarter.',
      '90d2': 'Compliance training goals met; HRIS acceptance reporting on track.',
      '90d3': 'Growing strength in analytics; recommend continued dashboard and enablement work.',
      '90d4': 'Works well with finance leadership and cross-functional stakeholders.',
      '90d5': 'Budget for analytics coursework and protected time for manager toolkit work.',
    },
    signatureName: 'Hannah Reed',
    completedSelf: {
      q1: 'Supported three annual review cycles and policy updates on schedule.',
      q2: 'One compliance training rollout slipped one week due to scheduling.',
      q3: 'Partnered with finance and operations on performance program communications.',
      q4: 'Building expertise in HR analytics and employee experience tools.',
    },
    completedManager: {
      q1: 'Strong HR program delivery with reliable follow-through.',
      q2: 'Training delay was communicated early with a clear recovery plan.',
      q3: 'Effective cross-functional partner on performance initiatives.',
      q4: 'Support continued development in analytics and change management.',
    },
    pendingSelf: {
      q1: 'Coordinated launch communications for the 2025 performance cycle across all divisions.',
      q2: 'Employee acknowledgment reporting needed one extra dashboard iteration.',
      q3: 'Worked with HRIS on acceptance workflow requirements and training.',
      q4: 'Focused on manager enablement materials for disagree / escalation paths.',
    },
    pendingManager: {
      q1: 'Excellent ownership of the performance program rollout.',
      q2: 'Dashboard iteration is on track for the next sprint.',
      q3: 'Clear partner to finance leadership on cycle status.',
      q4: 'Continue building manager toolkit for acceptance conversations.',
    },
    acceptanceComment:
      'Reviewed 2024 goals with Lisa; aligned on analytics training and Q1 compliance priorities.',
    completedSelfDocuments: [
      {
        id: 'doc-walk-hr1-2024-program',
        fileName: 'Review-Cycle-Program-Summary.pdf',
        sizeBytes: 356_352,
        mimeType: 'application/pdf',
        uploadedAt: '2024-02-11T09:30:00Z',
      },
      {
        id: 'doc-walk-hr1-2024-training',
        fileName: 'Compliance-Training-Completion.xlsx',
        sizeBytes: 64_512,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        uploadedAt: '2024-02-11T09:34:00Z',
      },
    ],
    completedManagerDocuments: [
      {
        id: 'doc-walk-hr1-2024-feedback',
        fileName: 'Stakeholder-Feedback-Notes.pdf',
        sizeBytes: 142_336,
        mimeType: 'application/pdf',
        uploadedAt: '2024-02-26T13:45:00Z',
      },
    ],
  }),
]

/** @deprecated use isMyPerformanceWalkthroughReview */
export const DEMO_SARAH_MY_PERFORMANCE_EMPLOYEE_ID = 'emp-3'

export function isSarahMyPerformanceDemoReview(reviewId: string): boolean {
  return isMyPerformanceWalkthroughReview(reviewId)
}

/** Lisa Wong final-approval demo — reset from seed on each load so the walkthrough stays available. */
export const DEMO_LISA_FINAL_APPROVAL_CYCLE_ID = 'cycle-final-pending'

/** Small roster for “ready for final approval” demo (Lisa Wong closes via signature). */
const FINAL_APPROVAL_PENDING_EMPLOYEE_IDS = ['emp-8', 'emp-9', 'emp-10', 'emp-11'] as const

function createFinalApprovalPendingReviews(people: Person[]): PerformanceReview[] {
  const selfEval = {
    answers: {
      q1: 'Met quarterly close and reporting deadlines.',
      q2: 'One automation backlog item carried to next quarter.',
      q3: 'Partnered with operations and HR on budget planning.',
      q4: 'Pursuing advanced Excel and FP&A coursework.',
    },
    completedAt: '2025-02-14T10:00:00Z',
  }
  const managerReview = {
    answers: {
      q1: 'Reliable contributor with strong attention to detail.',
      q2: 'Backlog item is tracked with a clear owner.',
      q3: 'Effective cross-functional communication.',
      q4: 'Support continued professional development.',
    },
    completedAt: '2025-02-28T14:00:00Z',
  }
  const acknowledgement = {
    acknowledged: true,
    completedAt: '2025-03-10T09:00:00Z',
  }

  return FINAL_APPROVAL_PENDING_EMPLOYEE_IDS.map((employeeId, index) => {
    const person = people.find((entry) => entry.id === employeeId)
    return {
      id: `rev-final-pending-${index + 1}`,
      cycleId: 'cycle-final-pending',
      employeeId,
      managerId: person?.managerId ?? 'mgr-2',
      status: 'completed' as const,
      selfEval,
      managerReview,
      acknowledgement,
    }
  })
}

const finalApprovalPendingReviews = createFinalApprovalPendingReviews(seedPeople)

export const seedCycles: ReviewCycle[] = [
  {
    id: 'cycle-2024',
    name: '2024 Annual Review Cycle',
    description: 'Annual performance reviews for all employees',
    createdBy: 'HR Admin',
    templateId: 'tpl-annual',
    startDate: '2024-01-15',
    dueDate: '2024-03-30',
    includesSelfEvaluation: true,
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2024-02-15',
      manager: '2024-03-01',
      acknowledgement: '2024-03-15',
    }),
    ratingScale: defaultRatingScale,
    status: 'active',
    employeeIds: [...MGR1_CORE_TEAM_EMPLOYEE_IDS, 'mgr-1', 'hr-1'],
  },
  {
    id: 'cycle-final-pending',
    name: '2025 Finance Annual Review',
    description:
      'Finance team annual reviews — all participant work is complete; awaiting cycle completion to close.',
    createdBy: 'Hannah Reed',
    templateId: 'tpl-annual',
    startDate: '2025-01-15',
    dueDate: '2025-03-30',
    includesSelfEvaluation: true,
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2025-02-15',
      manager: '2025-03-01',
      acknowledgement: '2025-03-15',
    }),
    ratingScale: defaultRatingScale,
    status: 'active',
    employeeIds: [...FINAL_APPROVAL_PENDING_EMPLOYEE_IDS],
  },
  {
    id: 'cycle-2025',
    name: '2025 Annual Review',
    description: 'Year-end performance reviews with self-evaluation and manager feedback.',
    createdBy: 'Hannah Reed',
    templateId: 'tpl-annual',
    startDate: '2026-06-01',
    dueDate: '2026-12-15',
    includesSelfEvaluation: true,
    workflowKickoffMode: 'parallel',
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2026-08-31',
      manager: '2026-10-31',
      acknowledgement: '2026-12-10',
    }),
    ratingScale: defaultRatingScale,
    status: 'active',
    employeeIds: [...CYCLE_2025_EMPLOYEE_IDS, 'mgr-1', 'hr-1'],
  },
  {
    id: 'cycle-90-days',
    name: '90 Days at Work Check-in',
    description: 'Manager-led 90-day progress review for recent hires.',
    createdBy: 'HR Admin',
    templateId: 'tpl-90-days',
    startDate: '2025-10-15',
    dueDate: '2025-11-30',
    includesSelfEvaluation: false,
    workflow: workflowWithDeadlines(workflowFromLegacy(false), {
      manager: '2025-11-15',
      acknowledgement: '2025-11-25',
    }),
    ratingScale: defaultRatingScale,
    status: 'active',
    employeeIds: ['emp-1', 'emp-2', 'emp-3'],
  },
  {
    id: 'cycle-2023',
    name: '2023 Annual Review',
    description: 'Completed annual review cycle for the prior fiscal year.',
    createdBy: 'HR Admin',
    templateId: 'tpl-annual',
    startDate: '2023-10-01',
    dueDate: '2023-12-31',
    includesSelfEvaluation: true,
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2023-11-01',
      manager: '2023-12-01',
      acknowledgement: '2023-12-15',
    }),
    ratingScale: defaultRatingScale,
    status: 'completed',
    employeeIds: ['emp-4', 'emp-5', 'emp-6', 'mgr-1'],
  },
  {
    id: 'cycle-2025-midyear',
    name: '2025 Mid-Year Review Cycle',
    description: 'Completed mid-year check-in for the operations team.',
    createdBy: 'HR Admin',
    templateId: 'tpl-annual',
    startDate: '2025-04-01',
    dueDate: '2025-06-30',
    includesSelfEvaluation: true,
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2025-05-15',
      manager: '2025-06-10',
      acknowledgement: '2025-06-25',
    }),
    ratingScale: defaultRatingScale,
    status: 'completed',
    employeeIds: [...MGR1_CORE_TEAM_EMPLOYEE_IDS],
  },
  {
    id: 'cycle-2026-midyear-draft',
    name: '2026 Mid-Year Review',
    description: 'Draft mid-year check-in for Project Beta — not yet launched.',
    createdBy: 'Hannah Reed',
    templateId: 'tpl-annual',
    startDate: '2026-07-01',
    dueDate: '2026-08-31',
    includesSelfEvaluation: true,
    workflow: workflowWithDeadlines(createDefaultWorkflowSteps(), {
      employee: '2026-07-31',
      manager: '2026-08-15',
      acknowledgement: '2026-08-28',
    }),
    ratingScale: defaultRatingScale,
    status: 'draft',
    employeeIds: ['emp-4', 'emp-5', 'emp-10', 'emp-11'],
    attachedGroupIds: ['rgrp-project-beta'],
    reviewerAssignments: {
      'emp-4': { type: 'custom', customManagerId: 'mgr-2' },
      'emp-5': { type: 'custom', customManagerId: 'mgr-2' },
      'emp-10': { type: 'custom', customManagerId: 'mgr-2' },
      'emp-11': { type: 'custom', customManagerId: 'mgr-2' },
    },
  },
]

const seedReviewsRaw: PerformanceReview[] = [
  {
    id: 'rev-2024-1',
    cycleId: 'cycle-2024',
    employeeId: 'emp-1',
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Delivered two major site rollouts on schedule.',
        q2: 'Certification delayed due to travel.',
        q3: 'Partnered with safety and finance weekly.',
        q4: 'Interested in project management training.',
      },
      completedAt: '2024-02-15T10:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Strong delivery on rollout milestones.',
        q2: 'Certification should remain a priority.',
        q3: 'Excellent cross-team collaboration.',
        q4: 'Approve PM training request.',
      },
      completedAt: '2024-03-01T14:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2024-03-05T09:00:00Z',
      decision: 'disagree',
      comment:
        'I disagree with the certification feedback; my manager and I documented a revised completion plan in our meeting.',
      signature: 'Jane Alvarez',
      signedDate: '2024-03-05',
      hrEscalationRequired: true,
    },
  },
  {
    id: 'rev-2024-2',
    cycleId: 'cycle-2024',
    employeeId: 'emp-2',
    managerId: 'mgr-1',
    status: 'manager_pending',
    selfEval: {
      answers: {
        q1: 'Supported three concurrent projects.',
        q2: 'Automation backlog item slipped one sprint.',
        q3: 'Coordinated with operations and IT.',
        q4: 'Want to grow data analysis skills.',
      },
      completedAt: '2024-02-20T11:00:00Z',
    },
  },
  {
    id: 'rev-2024-3',
    cycleId: 'cycle-2024',
    employeeId: 'emp-3',
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Closed monthly close on time each quarter.',
        q2: 'One reconciliation backlog item carried over.',
        q3: 'Partnered with operations on cost reporting.',
        q4: 'Pursuing CPA study hours.',
      },
      completedAt: '2024-02-11T10:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Reliable accounting support for the operations team.',
        q2: 'Backlog item tracked with clear owners.',
        q3: 'Strong cross-functional communication.',
        q4: 'Encourage CPA progress.',
      },
      completedAt: '2024-02-26T14:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2024-03-02T09:00:00Z',
      decision: 'agree',
      comment: 'Discussed ratings and development goals with Mike; aligned on CPA study plan.',
      signature: 'Sarah Miller',
      signedDate: '2024-03-02',
    },
  },
  {
    id: 'rev-2024-4',
    cycleId: 'cycle-2024',
    employeeId: 'emp-4',
    managerId: 'mgr-1',
    status: 'acknowledgement_pending',
    selfEval: {
      answers: {
        q1: 'Kept inbound and outbound logistics on schedule through peak season.',
        q2: 'Vendor onboarding slipped by one week.',
        q3: 'Partnered with warehouse and finance teams daily.',
        q4: 'Interested in supply-chain certification.',
      },
      completedAt: '2024-02-12T10:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Reliable logistics execution with strong attention to detail.',
        q2: 'Vendor onboarding delay is documented with a recovery plan.',
        q3: 'Collaborates well across teams.',
        q4: 'Support certification goals next cycle.',
      },
      completedAt: '2024-02-28T16:00:00Z',
    },
  },
  {
    id: 'rev-2024-5',
    cycleId: 'cycle-2024',
    employeeId: 'emp-5',
    managerId: 'mgr-1',
    status: 'manager_pending',
    selfEval: {
      answers: {
        q1: 'Maintained crew schedules with fewer last-minute changes.',
        q2: 'Overtime crept up during two holiday weekends.',
        q3: 'Coordinated closely with field supervisors.',
        q4: 'Want to improve workforce planning tools.',
      },
      completedAt: '2024-02-19T09:00:00Z',
    },
  },
  {
    id: 'rev-2024-6',
    cycleId: 'cycle-2024',
    employeeId: 'emp-6',
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Maintained site safety metrics above target.',
        q2: 'Staffing gaps on night shift persisted in Q4.',
        q3: 'Coordinated with safety and HR on training.',
        q4: 'Focused on supervisor certification.',
      },
      completedAt: '2024-02-09T11:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Strong site leadership and safety culture.',
        q2: 'Night shift staffing plan approved for next quarter.',
        q3: 'Effective partner to HR and safety teams.',
        q4: 'Support certification timeline.',
      },
      completedAt: '2024-02-25T15:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2024-03-06T10:00:00Z',
    },
  },
  {
    id: 'rev-2024-7',
    cycleId: 'cycle-2024',
    employeeId: 'emp-7',
    managerId: 'mgr-1',
    status: 'manager_pending',
    selfEval: {
      answers: {
        q1: 'Led monthly safety stand-downs and reduced near-miss reports.',
        q2: 'Two audit findings remain open from Q3.',
        q3: 'Worked with operations and HR on compliance training.',
        q4: 'Focused on advanced safety leadership coursework.',
      },
      completedAt: '2024-02-21T11:30:00Z',
      supportingDocuments: [
        {
          id: 'doc-rev-2024-7-safety',
          fileName: 'Q4-Safety-Stand-Down-Summary.pdf',
          sizeBytes: 482_304,
          mimeType: 'application/pdf',
          uploadedAt: '2024-02-21T11:20:00Z',
        },
        {
          id: 'doc-rev-2024-7-cert',
          fileName: 'OSHA-30-Certificate.pdf',
          sizeBytes: 216_064,
          mimeType: 'application/pdf',
          uploadedAt: '2024-02-21T11:22:00Z',
        },
      ],
    },
  },
  {
    id: 'rev-2024-8',
    cycleId: 'cycle-2024',
    employeeId: 'emp-16',
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Exceeded quota on two enterprise accounts.',
        q2: 'Pipeline hygiene needs improvement in CRM.',
        q3: 'Partnered with marketing on regional campaigns.',
        q4: 'Building executive presentation skills.',
      },
      completedAt: '2024-02-10T14:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Strong sales outcomes with consistent client follow-up.',
        q2: 'CRM discipline should be a Q2 focus.',
        q3: 'Effective collaborator with marketing.',
        q4: 'Encourage continued presentation coaching.',
      },
      completedAt: '2024-02-27T13:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2024-03-04T10:00:00Z',
    },
  },
  {
    id: 'rev-2024-9',
    cycleId: 'cycle-2024',
    employeeId: 'emp-17',
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Supported four concurrent RFP responses on time.',
        q2: 'Handoff delays occurred on one enterprise deal.',
        q3: 'Aligned sales ops with account executives weekly.',
        q4: 'Interested in sales operations analytics.',
      },
      completedAt: '2024-02-22T08:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Dependable sales ops partner during a heavy RFP season.',
        q2: 'Handoff issue resolved with new checklist.',
        q3: 'Strong alignment with account executives.',
        q4: 'Analytics training approved.',
      },
      completedAt: '2024-03-01T12:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2024-03-07T09:30:00Z',
    },
  },
  {
    id: 'rev-2024-10',
    cycleId: 'cycle-2024',
    employeeId: 'emp-18',
    managerId: 'mgr-1',
    status: 'acknowledgement_pending',
    selfEval: {
      answers: {
        q1: 'Grew regional revenue 8% year over year.',
        q2: 'Two key accounts renewed late in the quarter.',
        q3: 'Coached two account executives through complex deals.',
        q4: 'Prioritizing strategic account planning.',
      },
      completedAt: '2024-02-14T12:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Solid regional leadership with measurable growth.',
        q2: 'Renewal timing created unnecessary end-of-quarter pressure.',
        q3: 'Strong coach to the sales team.',
        q4: 'Continue strategic planning focus.',
      },
      completedAt: '2024-03-03T15:00:00Z',
    },
  },
  ...finalApprovalPendingReviews,
  ...cycle2025Reviews,
  ...myPerformanceWalkthroughReviews,
  {
    id: 'rev-2026-midyear-draft-4',
    cycleId: 'cycle-2026-midyear-draft',
    employeeId: 'emp-4',
    managerId: 'mgr-2',
    reviewerType: 'custom',
    customReviewerName: 'Lisa Wong',
    status: 'not_started',
  },
  {
    id: 'rev-2026-midyear-draft-5',
    cycleId: 'cycle-2026-midyear-draft',
    employeeId: 'emp-5',
    managerId: 'mgr-2',
    reviewerType: 'custom',
    customReviewerName: 'Lisa Wong',
    status: 'not_started',
  },
  {
    id: 'rev-2026-midyear-draft-10',
    cycleId: 'cycle-2026-midyear-draft',
    employeeId: 'emp-10',
    managerId: 'mgr-2',
    reviewerType: 'custom',
    customReviewerName: 'Lisa Wong',
    status: 'not_started',
  },
  {
    id: 'rev-2026-midyear-draft-11',
    cycleId: 'cycle-2026-midyear-draft',
    employeeId: 'emp-11',
    managerId: 'mgr-2',
    reviewerType: 'custom',
    customReviewerName: 'Lisa Wong',
    status: 'not_started',
  },
  {
    id: 'rev-4',
    cycleId: 'cycle-90-days',
    employeeId: 'emp-1',
    managerId: 'mgr-1',
    status: 'completed',
    managerReview: {
      answers: {
        g1: 'Met rollout milestone ahead of schedule.',
        g2: 'On track; needs one more vendor sign-off.',
        g3: 'Completed safety audit remediation.',
        g4: 'Deferred — capacity redirected to rollout.',
        g5: 'Not applicable this quarter.',
      },
      completedAt: '2025-09-15T11:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2025-09-16T09:00:00Z',
    },
  },
  {
    id: 'rev-5',
    cycleId: 'cycle-90-days',
    employeeId: 'emp-2',
    managerId: 'mgr-1',
    status: 'manager_pending',
  },
  {
    id: 'rev-mgr1-2025-self',
    cycleId: 'cycle-2025',
    employeeId: 'mgr-1',
    managerId: 'sup-1',
    reviewerType: 'supervisor',
    status: 'self_eval_pending',
  },
  {
    id: 'rev-mgr1-2024-ack',
    cycleId: 'cycle-2024',
    employeeId: 'mgr-1',
    managerId: 'sup-1',
    reviewerType: 'supervisor',
    status: 'acknowledgement_pending',
    selfEval: {
      answers: {
        q1: 'Led operations through two major site expansions and improved on-time delivery by 12%.',
        q2: 'Delayed rollout of the new scheduling tool due to vendor timeline shifts.',
        q3: 'Partnered weekly with finance, HR, and field supervisors on staffing plans.',
        q4: 'Want to strengthen executive communication and strategic planning skills.',
      },
      completedAt: '2024-02-18T09:30:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Strong leadership on expansion projects with measurable operational gains.',
        q2: 'Scheduling tool delay was communicated early; recovery plan is in place.',
        q3: 'Highly effective cross-functional collaboration.',
        q4: 'Support leadership development goals for the next cycle.',
      },
      completedAt: '2024-03-02T15:00:00Z',
    },
  },
  {
    id: 'rev-mgr1-2023-done',
    cycleId: 'cycle-2023',
    employeeId: 'mgr-1',
    managerId: 'sup-1',
    reviewerType: 'supervisor',
    status: 'completed',
    selfEval: {
      answers: {
        q1: 'Stabilized crew scheduling after the regional reorganization.',
        q2: 'Missed Q3 training completion target for two direct reports.',
        q3: 'Worked closely with safety and logistics on compliance initiatives.',
        q4: 'Focused on coaching skills and workforce planning.',
      },
      completedAt: '2023-11-05T10:00:00Z',
    },
    managerReview: {
      answers: {
        q1: 'Delivered steady operational performance through a difficult transition.',
        q2: 'Training gaps are being addressed with a revised plan.',
        q3: 'Reliable partner to peer managers and corporate stakeholders.',
        q4: 'Continue building the leadership bench on the operations team.',
      },
      completedAt: '2023-12-03T14:00:00Z',
    },
    acknowledgement: {
      acknowledged: true,
      completedAt: '2023-12-08T11:00:00Z',
    },
  },
]

const MIDYEAR_2025_ANSWERS: Record<string, { self: Record<string, string>; manager: Record<string, string> }> = {
  'emp-7': {
    self: {
      q1: 'Organized the spring safety stand-down for all crews.',
      q2: 'Learning the incident reporting process for subcontractors.',
      q4: 'Launch a daily hazard assessment checklist.',
    },
    manager: {
      q1: 'The stand-down was well attended and well received.',
      q2: 'Pair with the operations lead on the next two subcontractor incidents.',
      q4: "Good goal. Let's review a draft of the checklist by August.",
    },
  },
}

const DEFAULT_MIDYEAR_2025_ANSWERS = {
  self: {
    q1: 'Kept project deliverables on schedule through the spring workload peak.',
    q2: 'Documentation for handoffs is still inconsistent.',
    q3: 'Partnered with scheduling and finance on weekly status reviews.',
    q4: 'Build stronger reporting and analysis skills.',
  },
  manager: {
    q1: 'Reliable delivery during a busy quarter.',
    q2: 'Agree — use the shared handoff template for every project.',
    q3: 'Strong cross-team partner; keep it up.',
    q4: 'Enroll in the reporting fundamentals course before year end.',
  },
}

const MIDYEAR_2025_DOCUMENTS: Record<
  string,
  { self: SupportingDocumentAttachment[]; manager: SupportingDocumentAttachment[] }
> = {
  'emp-7': {
    self: [
      {
        id: 'doc-midyear-emp-7-standdown',
        fileName: 'Spring-Safety-Stand-Down-Attendance.pdf',
        sizeBytes: 318_464,
        mimeType: 'application/pdf',
        uploadedAt: '2025-05-12T09:45:00Z',
      },
    ],
    manager: [
      {
        id: 'doc-midyear-emp-7-plan',
        fileName: 'Subcontractor-Incident-Coaching-Plan.docx',
        sizeBytes: 74_752,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        uploadedAt: '2025-06-09T14:40:00Z',
      },
    ],
  },
}

const midyear2025Reviews: PerformanceReview[] = MGR1_CORE_TEAM_EMPLOYEE_IDS.map((employeeId) => {
  const answers = MIDYEAR_2025_ANSWERS[employeeId] ?? DEFAULT_MIDYEAR_2025_ANSWERS
  const documents = MIDYEAR_2025_DOCUMENTS[employeeId]
  return {
    id: `rev-2025-midyear-${employeeId}`,
    cycleId: 'cycle-2025-midyear',
    employeeId,
    managerId: 'mgr-1',
    status: 'completed',
    selfEval: {
      answers: answers.self,
      completedAt: '2025-05-12T10:00:00Z',
      supportingDocuments: documents?.self,
    },
    managerReview: {
      answers: answers.manager,
      completedAt: '2025-06-09T15:00:00Z',
      supportingDocuments: documents?.manager,
    },
    acknowledgement: { acknowledged: true, completedAt: '2025-06-20T09:30:00Z' },
  }
})

export const seedReviews: PerformanceReview[] = enrichReviewsWithOverallRatings(
  [...seedReviewsRaw, ...midyear2025Reviews],
  seedCycles,
)

export function createEmptyQuestion(order: number): Question {
  return {
    id: `q-${crypto.randomUUID().slice(0, 8)}`,
    label: '',
    required: false,
    weight: 0,
    order,
    type: 'textarea',
    enableWeight: false,
    enableRatingScale: false,
  }
}

export function createEmptyTemplate(): ReviewTemplate {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
    name: '',
    description: '',
    questions: [createEmptyQuestion(1), createEmptyQuestion(2)],
    lifecycleStatus: 'draft',
    isArchived: false,
    updatedAt: today,
  }
}
