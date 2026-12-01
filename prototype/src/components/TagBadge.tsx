import { ModusWcBadge } from '@trimble-oss/moduswebcomponents-react'
import { statusBadgeCustomClass, type StatusBadgeSemanticColor } from '../utils/status'

type TagBadgeProps = {
  label: string
  color?: StatusBadgeSemanticColor
  /** Fully rounded status pill, matching dashboard and cycle tables. */
  pill?: boolean
}

/** Neutral metadata labels (counts, categories, departments) — same chrome as status badges. */
export function TagBadge({ label, color = 'tertiary', pill = false }: TagBadgeProps) {
  return (
    <ModusWcBadge
      variant="outlined"
      color={color}
      size="sm"
      customClass={statusBadgeCustomClass(color, pill)}
    >
      {label}
    </ModusWcBadge>
  )
}
