import {
  ModusWcInputFeedback,
  ModusWcRating,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react'
import type { RatingScaleConfig } from '../types'

export function ReadOnlyRatingField({
  ratingScale,
  value,
}: {
  ratingScale: RatingScaleConfig
  value: number | null
}) {
  const count = ratingScale.max - ratingScale.min + 1
  const hasRating = value != null && value >= ratingScale.min && value <= ratingScale.max
  const selectedLabel = hasRating ? ratingScale.labels[value - ratingScale.min] : undefined

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--modus-wc-color-base-200)] bg-[var(--modus-wc-color-base-page)] p-4">
      <ModusWcTypography
        hierarchy="p"
        size="sm"
        weight="semibold"
        customClass="!m-0"
        label="Overall Performance Rating"
      />
      <div className="tq-rating-readonly">
        <ModusWcRating
          variant="star"
          count={count}
          value={hasRating ? value : 0}
          size="md"
          disabled
          aria-label={
            hasRating
              ? `Overall performance rating: ${value} of ${ratingScale.max}${selectedLabel ? `, ${selectedLabel}` : ''}`
              : 'Overall performance rating: not rated'
          }
          getAriaLabelText={(ratingValue) =>
            ratingScale.labels[ratingValue - ratingScale.min] ?? `Rating ${ratingValue}`
          }
        />
      </div>
      <ModusWcTypography
        hierarchy="p"
        size="sm"
        weight={hasRating ? 'semibold' : 'normal'}
        customClass={
          hasRating
            ? '!m-0 text-[var(--modus-wc-color-primary)]'
            : '!m-0 italic text-[var(--modus-wc-color-base-content-low-contrast)]'
        }
        label={
          hasRating
            ? `${value} — ${selectedLabel ?? `of ${ratingScale.max}`}`
            : 'No rating provided.'
        }
      />
    </div>
  )
}

type PerformanceRatingScaleFieldProps = {
  ratingScale: RatingScaleConfig
  value: number
  onChange: (value: number) => void
  error?: string
}

export function PerformanceRatingScaleField({
  ratingScale,
  value,
  onChange,
  error,
}: PerformanceRatingScaleFieldProps) {
  const count = ratingScale.max - ratingScale.min + 1
  const selectedLabel =
    value >= ratingScale.min && value <= ratingScale.max
      ? ratingScale.labels[value - ratingScale.min]
      : undefined

  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border border-[var(--modus-wc-color-base-200)] bg-[var(--modus-wc-color-base-page)] p-4${
        error ? ' tq-rating-field--invalid' : ''
      }`}
    >
      <div className="flex flex-col gap-1">
        <ModusWcTypography
          hierarchy="p"
          size="sm"
          weight="semibold"
          customClass="!m-0"
          label="Overall Performance Rating *"
        />
        <ModusWcTypography
          hierarchy="p"
          size="xs"
          customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
          label={`Select a rating from ${ratingScale.min} (${ratingScale.labels[0]}) to ${ratingScale.max} (${ratingScale.labels[ratingScale.labels.length - 1]}).`}
        />
      </div>

      <ModusWcRating
        variant="star"
        count={count}
        value={value}
        size="md"
        aria-label="Overall performance rating"
        aria-required="true"
        aria-invalid={error ? 'true' : undefined}
        getAriaLabelText={(ratingValue) =>
          ratingScale.labels[ratingValue - ratingScale.min] ?? `Rating ${ratingValue}`
        }
        onRatingChange={(e: CustomEvent<{ newRating: number }>) => onChange(e.detail.newRating)}
      />

      {error ? <ModusWcInputFeedback level="error" message={error} size="md" /> : null}

      {selectedLabel && (
        <ModusWcTypography
          hierarchy="p"
          size="sm"
          weight="semibold"
          customClass="!m-0 text-[var(--modus-wc-color-primary)]"
          label={`${value} — ${selectedLabel}`}
        />
      )}

      <ul className="tq-rating-scale-legend" aria-label="Rating scale definitions">
        {ratingScale.labels.map((label, index) => (
          <li key={`${ratingScale.min + index}-${label}`}>
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              customClass="!m-0 text-[var(--modus-wc-color-base-content-low-contrast)]"
              label={`${ratingScale.min + index}: ${label}`}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
