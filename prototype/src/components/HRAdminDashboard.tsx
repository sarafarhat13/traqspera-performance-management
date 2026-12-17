import { useCallback, useMemo, useState } from 'react'
import {
  ModusWcButton,
  ModusWcCard,
  ModusWcIcon,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import { usePerformance } from '../context/PerformanceContext'
import { computeCycleStats } from '../utils/cycleStats'
import {
  countActiveDashboardFilters,
  computeDashboardPackageCounts,
  createDefaultDashboardFilters,
  filterDashboardCycles,
  cycleReviewersSummary,
  reviewerOptionsFromReviews,
  type DashboardFilters,
} from '../utils/dashboardFilters'
import { CYCLE_STATUS_LABELS, formatDate } from '../utils/status'
import {
  getCycleDisplayEndDate,
  getCycleDisplayStartDate,
} from '../utils/cycleDisplay'
import { TraqsperaPageBody, TraqsperaPageHeader } from './TraqsperaPageHeader'
import { TRAQ_CARD_CLASS } from '../layouts/traqsperaShellConstants'
import { ReviewCycleCard } from './ReviewCycleCard'
import { PerformanceDashboardFilterBar } from './PerformanceDashboardFilterBar'
import { PerformanceDataTable } from './PerformanceDataTable'
import {
  createCycleStatusBadge,
  createTableActionButton,
  createTableActionGroup,
  createTableIconActionButton,
} from '../utils/modusTableCells'
import type { CycleStatus } from '../types'
import { DEMO_LISA_FINAL_APPROVAL_CYCLE_ID } from '../data/seed'

type DashboardViewMode = 'card' | 'table'

export function HRAdminDashboard() {
  const {
    state,
    setView,
    selectCycle,
    openCycleDraft,
    duplicateCycle,
    getTemplate,
    getPerson,
  } = usePerformance()
  const [viewMode, setViewMode] = useState<DashboardViewMode>('table')
  const [filters, setFilters] = useState<DashboardFilters>(() => createDefaultDashboardFilters())
  const [filterFieldsKey, setFilterFieldsKey] = useState(0)

  const openCycle = useCallback(
    (cycleId: string) => {
      selectCycle(cycleId)
      setView('cycle_details')
    },
    [selectCycle, setView],
  )

  const reviewerOptions = useMemo(
    () => reviewerOptionsFromReviews(state.reviews, getPerson),
    [state.reviews, getPerson],
  )

  const filteredCycles = useMemo(() => {
    const list = filterDashboardCycles(state.cycles, state.reviews, state.people, filters)
    const demo = list.find((cycle) => cycle.id === DEMO_LISA_FINAL_APPROVAL_CYCLE_ID)
    if (!demo) return list
    return [demo, ...list.filter((cycle) => cycle.id !== DEMO_LISA_FINAL_APPROVAL_CYCLE_ID)]
  }, [state.cycles, state.reviews, state.people, filters])

  const packageStatusCounts = useMemo(() => {
    const { status: _status, ...filtersWithoutStatus } = filters
    return computeDashboardPackageCounts(
      state.cycles,
      state.reviews,
      state.people,
      filtersWithoutStatus,
    )
  }, [state.cycles, state.reviews, state.people, filters])

  const activeFilterCount = useMemo(() => countActiveDashboardFilters(filters), [filters])

  const tableData = useMemo(
    () =>
      filteredCycles.map((cycle) => {
        const stats = computeCycleStats(cycle, state.reviews)
        return {
          id: cycle.id,
          name: cycle.name,
          status: cycle.status,
          statusLabel: CYCLE_STATUS_LABELS[cycle.status],
          startDate: getCycleDisplayStartDate(cycle)
            ? formatDate(getCycleDisplayStartDate(cycle))
            : '—',
          dueDate: getCycleDisplayEndDate(cycle)
            ? formatDate(getCycleDisplayEndDate(cycle))
            : '—',
          employees: String(stats.totalEmployees),
          reviewers: cycleReviewersSummary(cycle.id, state.reviews, getPerson),
          progress: `${stats.percentComplete}%`,
        }
      }),
    [filteredCycles, state.reviews, getPerson],
  )

  const tableColumns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Review Cycle',
        accessor: 'name',
        sortable: true,
        cellRenderer: (value: unknown, row: unknown) => {
          const record = row as { id: string; status: CycleStatus }
          const isDraft = record.status === 'draft'
          const link = createTableActionButton(String(value), () =>
            isDraft ? openCycleDraft(record.id) : openCycle(record.id),
          )
          link.setAttribute(
            'aria-label',
            isDraft
              ? `Edit draft review cycle ${String(value)}`
              : `View details for ${String(value)}`,
          )
          return link
        },
      },
      {
        id: 'status',
        header: 'Status',
        accessor: 'statusLabel',
        sortable: true,
        cellRenderer: (_value: unknown, row: unknown) =>
          createCycleStatusBadge((row as { status: CycleStatus }).status),
      },
      { id: 'start', header: 'Start', accessor: 'startDate', sortable: true },
      { id: 'due', header: 'End', accessor: 'dueDate', sortable: true },
      { id: 'employees', header: 'Employees', accessor: 'employees', sortable: true },
      { id: 'reviewers', header: 'Reviewers', accessor: 'reviewers', sortable: true },
      { id: 'progress', header: 'Progress', accessor: 'progress', sortable: true },
      {
        id: 'actions',
        header: '',
        accessor: 'id',
        sortable: false,
        cellRenderer: (value: unknown, row: unknown) => {
          const cycleId = String(value)
          const record = row as { name: string; status: CycleStatus }
          const action =
            record.status === 'draft'
              ? createTableIconActionButton(`Edit draft review cycle ${record.name}`, 'pencil', () =>
                  openCycleDraft(cycleId),
                )
              : createTableIconActionButton(`View details for ${record.name}`, 'visibility_on', () =>
                  openCycle(cycleId),
                )
          const duplicate = createTableIconActionButton(
            `Duplicate review cycle ${record.name}`,
            'file_copy',
            () => duplicateCycle(cycleId),
          )
          return createTableActionGroup([action, duplicate], true)
        },
      },
    ],
    [openCycle, openCycleDraft, duplicateCycle],
  )

  const updateFilters = useCallback((patch: Partial<DashboardFilters>) => {
    setFilters((current) => ({ ...current, ...patch }))
  }, [])

  const clearFilters = useCallback(() => {
    requestAnimationFrame(() => {
      setFilters(createDefaultDashboardFilters())
      setFilterFieldsKey((key) => key + 1)
    })
  }, [])

  return (
    <TraqsperaPageBody>
      <TraqsperaPageHeader
        title="Review Cycles"
        subtitle="Create review cycles and track progress."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ModusWcButton
              variant="outlined"
              color="tertiary"
              size="sm"
              onButtonClick={() => setView('review_groups')}
            >
              Review Groups
            </ModusWcButton>
            <ModusWcButton
              variant="outlined"
              color="tertiary"
              size="sm"
              onButtonClick={() => setView('templates')}
            >
              Templates
            </ModusWcButton>
            <ModusWcButton
              variant="filled"
              color="primary"
              size="sm"
              onButtonClick={() => setView('launch_cycle_wizard')}
            >
              <ModusWcIcon name="add" size="xs" decorative />
              Create Cycle
            </ModusWcButton>
          </div>
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3">
          <PerformanceDashboardFilterBar
            filters={filters}
            counts={packageStatusCounts}
            reviewerOptions={reviewerOptions}
            activeFilterCount={activeFilterCount}
            filterFieldsKey={filterFieldsKey}
            viewMode={viewMode}
            showStatusChips={true}
            statusFilterMode="package"
            showFilterPanel={false}
            showReviewerInBar={true}
            searchAriaLabel="Search by cycle name or reviewer"
            onFiltersChange={updateFilters}
            onClearFilters={clearFilters}
            onViewModeChange={setViewMode}
          />

          <div hidden={filteredCycles.length > 0} aria-hidden={filteredCycles.length > 0}>
            <ModusWcCard bordered padding="compact" customClass={TRAQ_CARD_CLASS}>
              <ModusWcTypography
                hierarchy="p"
                size="sm"
                customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                label="No review cycles match the current filters. Try adjusting search, reviewer, or status."
              />
              {activeFilterCount > 0 && (
                <div className="mt-3">
                  <ModusWcButton variant="outlined" color="tertiary" size="sm" onButtonClick={clearFilters}>
                    Clear Filters
                  </ModusWcButton>
                </div>
              )}
            </ModusWcCard>
          </div>
          <div
            hidden={filteredCycles.length === 0 || viewMode !== 'card'}
            aria-hidden={filteredCycles.length === 0 || viewMode !== 'card'}
            className="flex flex-col gap-3"
          >
            {filteredCycles.map((cycle) => (
              <ReviewCycleCard
                key={cycle.id}
                cycle={cycle}
                reviews={state.reviews}
                templateDescription={getTemplate(cycle.templateId)?.description}
                onViewDetails={() => openCycle(cycle.id)}
                onEditDraft={() => openCycleDraft(cycle.id)}
                onDuplicate={() => duplicateCycle(cycle.id)}
              />
            ))}
          </div>
          <div hidden={filteredCycles.length === 0 || viewMode !== 'table'} aria-hidden={filteredCycles.length === 0 || viewMode !== 'table'}>
            <ModusWcCard bordered padding="compact" customClass={`${TRAQ_CARD_CLASS} tq-table-card`}>
              <PerformanceDataTable
                key="review-cycles-table"
                caption="Filtered Performance Review Cycles"
                columns={tableColumns}
                data={tableData}
              />
            </ModusWcCard>
          </div>
        </div>
      </div>
    </TraqsperaPageBody>
  )
}
