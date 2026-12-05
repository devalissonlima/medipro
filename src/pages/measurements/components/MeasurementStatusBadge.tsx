import { StatusBadge } from "@/components/shared/StatusBadge"
import {
  MEASUREMENT_STATUS_CONFIG,
  type MeasurementStatus,
} from "@/types/measurement"

interface MeasurementStatusBadgeProps {
  status: MeasurementStatus
  className?: string
}

export function MeasurementStatusBadge({
  status,
  className,
}: MeasurementStatusBadgeProps) {
  const config =
    MEASUREMENT_STATUS_CONFIG[status] ?? MEASUREMENT_STATUS_CONFIG.draft

  return (
    <StatusBadge
      status={status}
      label={config.label}
      className={className}
    />
  )
}
