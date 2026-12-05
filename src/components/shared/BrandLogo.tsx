import { useId } from "react"
import { cn } from "@/lib/utils"

export interface BrandLogoProps {
  collapsed?: boolean
  size?: "sm" | "md" | "lg"
  tone?: "light-on-dark" | "adaptive"
  className?: string
}

const SIZE_MAP = {
  sm: {
    box: "h-8 w-8",
    wordmark: "text-lg",
    gap: "gap-2.5",
  },
  md: {
    box: "h-9 w-9",
    wordmark: "text-xl",
    gap: "gap-3",
  },
  lg: {
    box: "h-11 w-11",
    wordmark: "text-2xl",
    gap: "gap-3.5",
  },
} as const

export function BrandLogo({
  collapsed = false,
  size = "md",
  tone = "light-on-dark",
  className,
}: BrandLogoProps) {
  const tokens = SIZE_MAP[size]
  const gradientId = useId()

  return (
    <div
      className={cn(
        "inline-flex items-center select-none shrink-0",
        collapsed ? "justify-center" : tokens.gap,
        className
      )}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={cn(
          tokens.box,
          "shrink-0 drop-shadow-[0_2px_6px_rgba(245,158,11,0.22)]"
        )}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="2"
            y1="2"
            x2="34"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="9"
          fill={`url(#${gradientId})`}
        />
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="8.5"
          stroke="#FEF3C7"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        {/* Esquadro técnico + arco estrutural */}
        <path
          d="M11 24.5V11.5H15.2V20.3H24.5V24.5H11Z"
          fill="#0B1120"
        />
        <path
          d="M18.5 11.5C22.09 11.5 25 14.41 25 18"
          stroke="#0B1120"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="24.5" cy="12" r="1.7" fill="#0B1120" />
      </svg>

      {!collapsed && (
        <span
          className={cn(
            "font-display font-extrabold tracking-tight leading-none whitespace-nowrap",
            tokens.wordmark,
            tone === "light-on-dark" ? "text-white" : "text-foreground"
          )}
        >
          Medi
          <span
            className={
              tone === "light-on-dark" ? "text-amber-400" : "text-primary"
            }
          >
            Pro
          </span>
        </span>
      )}
    </div>
  )
}
