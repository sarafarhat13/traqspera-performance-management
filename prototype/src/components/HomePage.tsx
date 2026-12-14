import { useMemo, useState, type ReactNode } from 'react'
import {
  ModusWcAlert,
  ModusWcBadge,
  ModusWcButton,
  ModusWcCard,
  ModusWcIcon,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import { usePerformance } from '../context/PerformanceContext'
import type { EmployeeDetailsTab } from '../types'
import { isLaunchedReviewCycle } from '../utils/status'
import { needsEmployeeSelfEval, needsManagerReview } from '../utils/workflow'
import { TraqsperaPageBody } from './TraqsperaPageHeader'

const SETUP_NOTICE_KEY = 'traqspera.home.setupNoticeDismissed'
const MAX_VISIBLE_TASKS = 5

const ATTESTATIONS = [
  { id: 'safety', title: 'Safety orientation', due: 'Due Nov 12, 2026' },
  { id: 'harassment', title: 'Harassment prevention', due: 'Due Nov 20, 2026' },
] as const

const ATTESTATION_TOTAL = 5

const NOTIFICATIONS = [
  { id: 'timesheet', title: 'Timesheet awaiting your approval', when: 'Today', unread: true },
  { id: 'paystub', title: 'Paystub for Nov 15 is ready', when: 'Yesterday', unread: false },
  { id: 'benefits', title: 'Benefits enrollment closes Dec 15', when: 'Nov 28', unread: false },
] as const

const DOCUMENTS = [
  'Employee Handbook',
  'Benefits Summary 2026',
  'Direct Deposit Authorization',
  'Form W-4',
] as const

type TaskKind = 'self' | 'ack' | 'manager'

type HomeTask = {
  id: string
  title: string
  detail: string
  kind: TaskKind
  reviewId: string
}

function readSetupNoticeVisible(): boolean {
  try {
    return sessionStorage.getItem(SETUP_NOTICE_KEY) !== '1'
  } catch {
    return true
  }
}

function HomeLinkButton({
  icon,
  label,
  onClick,
}: {
  icon: string
  label: string
  onClick: () => void
}) {
  return (
    <ModusWcButton variant="borderless" color="primary" size="sm" onButtonClick={onClick}>
      <ModusWcIcon name={icon} size="xs" decorative />
      {label}
    </ModusWcButton>
  )
}

function HomeCard({
  title,
  icon,
  children,
}: {
  title: string
  icon: string
  children: ReactNode
}) {
  return (
    <ModusWcCard bordered padding="compact" customClass="box-border flex h-full min-h-0 w-full flex-col">
      <div slot="title" className="mb-4 flex w-full min-w-0 items-center justify-start gap-2">
        <ModusWcIcon name={icon} decorative />
        <ModusWcTypography hierarchy="h3" size="md" weight="semibold" label={title} />
      </div>
      <div className="flex min-h-0 flex-col gap-2">{children}</div>
    </ModusWcCard>
  )
}

export function HomePage({ onOpenDocuments }: { onOpenDocuments?: () => void }) {
  const {
    state,
    setView,
    selectPerson,
    selectReview,
    setEmployeeDetailsTab,
    openManagerTeamReviews,
    openMyPerformance,
  } = usePerformance()
  const [setupNoticeVisible, setSetupNoticeVisible] = useState(readSetupNoticeVisible)

  const person = state.people.find((entry) => entry.id === state.activePersonId)
  const welcomeName = person?.name ?? 'there'

  const tasks = useMemo(() => {
    const personId = state.activePersonId
    const items: HomeTask[] = []

    for (const review of state.reviews) {
      const cycle = state.cycles.find((entry) => entry.id === review.cycleId)
      if (!cycle || !isLaunchedReviewCycle(cycle)) continue

      if (review.employeeId === personId && needsEmployeeSelfEval(cycle, review)) {
        items.push({
          id: `${review.id}-self`,
          title: 'Complete self-evaluation',
          detail: cycle.name,
          kind: 'self',
          reviewId: review.id,
        })
      }

      if (
        review.employeeId === personId &&
        review.status === 'acknowledgement_pending' &&
        !needsEmployeeSelfEval(cycle, review)
      ) {
        items.push({
          id: `${review.id}-ack`,
          title: 'Acknowledge your review',
          detail: cycle.name,
          kind: 'ack',
          reviewId: review.id,
        })
      }

      if (review.managerId === personId && needsManagerReview(cycle, review)) {
        const employee = state.people.find((entry) => entry.id === review.employeeId)
        items.push({
          id: `${review.id}-manager`,
          title: `Review ${employee?.name ?? 'employee'}`,
          detail: cycle.name,
          kind: 'manager',
          reviewId: review.id,
        })
      }
    }

    return items
  }, [state.activePersonId, state.cycles, state.people, state.reviews])

  const visibleTasks = tasks.slice(0, MAX_VISIBLE_TASKS)
  const hasManagerTask = tasks.some((task) => task.kind === 'manager')

  const openMyInfo = (tab: EmployeeDetailsTab) => {
    selectPerson(state.activePersonId)
    setEmployeeDetailsTab(tab)
    setView('employee_details')
  }

  const openTask = (task: HomeTask) => {
    selectReview(task.reviewId)
    if (task.kind === 'self') {
      setView('self_eval')
      return
    }
    if (task.kind === 'ack') {
      setView('acknowledgement')
      return
    }
    setView('manager_review')
  }

  const openAllTasks = () => {
    if (hasManagerTask) {
      openManagerTeamReviews()
      return
    }
    openMyPerformance()
  }

  const dismissSetupNotice = () => {
    try {
      sessionStorage.setItem(SETUP_NOTICE_KEY, '1')
    } catch {
      /* Session storage can be unavailable in private browsing. */
    }
    setSetupNoticeVisible(false)
  }

  return (
    <TraqsperaPageBody>
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
        <ModusWcTypography
          hierarchy="h1"
          size="2xl"
          weight="bold"
          label={`Welcome, ${welcomeName}`}
        />

        <div hidden={!setupNoticeVisible}>
          <ModusWcAlert
            variant="info"
            dismissible
            role="status"
            alertTitle="Getting things set up"
            alertDescription="We are getting things set up for you. It may take a minute or two before you can see links to your Earnings and Personal Information."
            onDismissClick={dismissSetupNotice}
          />
        </div>

        <section className="flex flex-col gap-3" aria-label="Quick Shortcuts">
          <ModusWcTypography hierarchy="h2" size="xl" weight="semibold" label="Quick Shortcuts" />
          <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2">
            <div className="h-full min-w-0">
              <HomeCard title="My Information" icon="user_account">
                <div className="home-link-list">
                  <HomeLinkButton
                    icon="user_account"
                    label="Personal & Employment"
                    onClick={() => openMyInfo('personal')}
                  />
                  <HomeLinkButton
                    icon="invoice"
                    label="Earnings"
                    onClick={() => openMyInfo('my_earnings')}
                  />
                  <HomeLinkButton
                    icon="clock"
                    label="My Hours (Timesheet Review)"
                    onClick={() => openMyInfo('my_hours')}
                  />
                  <HomeLinkButton
                    icon="certificate"
                    label="Certifications"
                    onClick={() => openMyInfo('certifications')}
                  />
                </div>
              </HomeCard>
            </div>
            <div className="h-full min-w-0">
              <HomeCard title="Time" icon="clock">
                <div className="home-link-list">
                  <HomeLinkButton
                    icon="clock"
                    label="Timesheets"
                    onClick={() => openMyInfo('my_hours')}
                  />
                  <HomeLinkButton
                    icon="person_clock"
                    label="Clock In and Out"
                    onClick={() => openMyInfo('my_hours')}
                  />
                  <HomeLinkButton
                    icon="view_list"
                    label="Timesheet Summary"
                    onClick={() => openMyInfo('my_hours')}
                  />
                  <HomeLinkButton
                    icon="time_off_work"
                    label="Time Off"
                    onClick={() => openMyInfo('time_off_balance')}
                  />
                </div>
              </HomeCard>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3" aria-label="Needs attention">
          <ModusWcTypography hierarchy="h2" size="xl" weight="semibold" label="Needs attention" />
          <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3">
            <div className="h-full min-w-0">
              <HomeCard title="Performance tasks due" icon="star">
                <div hidden={tasks.length > 0}>
                  <ModusWcTypography
                    hierarchy="p"
                    size="sm"
                    label="You have no performance tasks due."
                    customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                  />
                </div>
                <div hidden={tasks.length === 0} className="flex flex-col gap-2">
                  {visibleTasks.map((task) => (
                    <div key={task.id} className="flex min-w-0 flex-col items-start">
                      <HomeLinkButton icon="star" label={task.title} onClick={() => openTask(task)} />
                      <ModusWcTypography
                        hierarchy="p"
                        size="sm"
                        label={task.detail}
                        customClass="ps-7 text-[var(--modus-wc-color-base-content-low-contrast)]"
                      />
                    </div>
                  ))}
                </div>
                <div hidden={tasks.length <= MAX_VISIBLE_TASKS}>
                  <ModusWcButton variant="borderless" color="tertiary" size="sm" onButtonClick={openAllTasks}>
                    View all performance tasks
                  </ModusWcButton>
                </div>
              </HomeCard>
            </div>
            <div className="h-full min-w-0">
              <HomeCard title="Attestations" icon="clipboard">
                <ul className="home-status-list home-status-list--trail">
                  {ATTESTATIONS.map((item) => (
                    <li key={item.id}>
                      <div className="min-w-0 flex-1">
                        <ModusWcTypography hierarchy="p" size="sm" weight="semibold" label={item.title} />
                        <ModusWcTypography
                          hierarchy="p"
                          size="sm"
                          label={item.due}
                          customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                        />
                      </div>
                      <div className="shrink-0">
                        <ModusWcBadge variant="filled" color="warning" size="sm">
                          Overdue
                        </ModusWcBadge>
                      </div>
                    </li>
                  ))}
                </ul>
                <ModusWcTypography
                  hierarchy="p"
                  size="sm"
                  label={`${ATTESTATIONS.length} overdue of ${ATTESTATION_TOTAL} attestations`}
                  customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                />
              </HomeCard>
            </div>
            <div className="h-full min-w-0">
              <HomeCard title="Notifications" icon="notifications">
                <ul className="home-status-list home-status-list--trail">
                  {NOTIFICATIONS.map((item) => (
                    <li key={item.id}>
                      <div className="min-w-0 flex-1">
                        <ModusWcTypography hierarchy="p" size="sm" weight="semibold" label={item.title} />
                        <ModusWcTypography
                          hierarchy="p"
                          size="sm"
                          label={item.when}
                          customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                        />
                      </div>
                      <div className="shrink-0" hidden={!item.unread}>
                        <ModusWcBadge variant="filled" color="primary" size="sm">
                          New
                        </ModusWcBadge>
                      </div>
                    </li>
                  ))}
                </ul>
              </HomeCard>
            </div>
          </div>
        </section>

        <section aria-label="Documents">
          <HomeCard title="Documents" icon="folder_closed">
            <ul className="home-status-list">
              {DOCUMENTS.map((title) => (
                <li key={title}>
                  <ModusWcIcon name="document" size="sm" decorative />
                  <ModusWcTypography hierarchy="p" size="sm" label={title} />
                </li>
              ))}
            </ul>
            <div hidden={!onOpenDocuments}>
              <ModusWcButton
                variant="borderless"
                color="tertiary"
                size="sm"
                onButtonClick={onOpenDocuments}
              >
                View all documents
              </ModusWcButton>
            </div>
          </HomeCard>
        </section>
      </div>
    </TraqsperaPageBody>
  )
}
