import { useId, useRef } from "react"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { useMediaQuery } from "@/hooks/useMediaQuery"

gsap.registerPlugin(useGSAP)

const ORBIT_RADIUS = 195
const CENTER_X = 360
const CENTER_Y = 310

interface OrbitItem {
  id: string
  label: string
  angleDeg: number
}

const ORBIT_ITEMS: OrbitItem[] = [
  { id: "orcamento", label: "Orçamento", angleDeg: -90 },
  { id: "medicao", label: "Medição", angleDeg: -30 },
  { id: "clientes", label: "Clientes", angleDeg: 30 },
  { id: "anotacoes", label: "Anotações", angleDeg: 90 },
  { id: "financeiro", label: "Financeiro", angleDeg: 150 },
  { id: "pastas", label: "Pastas", angleDeg: 210 },
]

function renderOrbitIcon(id: string) {
  switch (id) {
    case "orcamento":
      return (
        <g>
          <path
            d="M-11 -14H5L11 -8V14H-11V-14Z"
            stroke="#E2E8F0"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="rgba(15, 23, 42, 0.55)"
          />
          <path
            d="M5 -14V-8H11"
            stroke="#E2E8F0"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line
            x1="-6"
            y1="-2"
            x2="6"
            y2="-2"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="-6"
            y1="3.5"
            x2="2"
            y2="3.5"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="5.5" cy="8.5" r="5" fill="#F59E0B" />
          <path
            d="M3.2 8.5L4.8 10.1L7.8 7"
            stroke="#0B1120"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )

    case "medicao":
      return (
        <g>
          <path
            d="M-13 12V-12H-6V5H13V12H-13Z"
            fill="rgba(245, 158, 11, 0.16)"
            stroke="#FBBF24"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line
            x1="-13"
            y1="-6"
            x2="-9.5"
            y2="-6"
            stroke="#FBBF24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <line
            x1="-13"
            y1="0"
            x2="-9.5"
            y2="0"
            stroke="#FBBF24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="12"
            x2="0"
            y2="8.5"
            stroke="#FBBF24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <line
            x1="6.5"
            y1="12"
            x2="6.5"
            y2="8.5"
            stroke="#FBBF24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M-1 -12C6.2 -12 12 -6.2 12 1"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="3 3"
          />
        </g>
      )

    case "clientes":
      return (
        <g>
          <rect
            x="-13"
            y="-12"
            width="14"
            height="24"
            rx="2"
            stroke="#E2E8F0"
            strokeWidth="2"
            fill="rgba(15, 23, 42, 0.55)"
          />
          <rect
            x="1"
            y="-4"
            width="12"
            height="16"
            rx="2"
            stroke="#38BDF8"
            strokeWidth="2"
            fill="rgba(15, 23, 42, 0.65)"
          />
          <line
            x1="-9"
            y1="-6"
            x2="-3"
            y2="-6"
            stroke="#FBBF24"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="-9"
            y1="-1"
            x2="-3"
            y2="-1"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="-9"
            y1="4"
            x2="-3"
            y2="4"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="5"
            y1="2"
            x2="9"
            y2="2"
            stroke="#38BDF8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="5"
            y1="7"
            x2="9"
            y2="7"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case "anotacoes":
      return (
        <g>
          <rect
            x="-11"
            y="-12"
            width="22"
            height="26"
            rx="3.5"
            stroke="#E2E8F0"
            strokeWidth="2"
            fill="rgba(15, 23, 42, 0.55)"
          />
          <rect x="-5" y="-15" width="10" height="5" rx="2" fill="#F59E0B" />
          <path
            d="M-6 -2L-4 0L-1 -3.5"
            stroke="#34D399"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="2"
            y1="-1.5"
            x2="7"
            y2="-1.5"
            stroke="#CBD5E1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M-6 5.5L-4 7.5L-1 4"
            stroke="#34D399"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="2"
            y1="6"
            x2="7"
            y2="6"
            stroke="#CBD5E1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case "financeiro":
      return (
        <g>
          <circle
            cx="0"
            cy="0"
            r="15"
            fill="rgba(245, 158, 11, 0.14)"
            stroke="#F59E0B"
            strokeOpacity="0.6"
            strokeWidth="1.75"
          />
          <text
            x="0"
            y="5.5"
            textAnchor="middle"
            fill="#FBBF24"
            fontSize="15"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, Inter, sans-serif"
            letterSpacing="-0.5"
          >
            R$
          </text>
        </g>
      )

    case "pastas":
    default:
      return (
        <g>
          <path
            d="M-13 -8C-13 -9.66 -11.66 -11 -10 -11H-3L0 -7H10C11.66 -7 13 -5.66 13 -4V9C13 10.66 11.66 12 10 12H-10C-11.66 12 -13 10.66 -13 9V-8Z"
            fill="rgba(245, 158, 11, 0.16)"
            stroke="#E2E8F0"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line
            x1="-8"
            y1="2"
            x2="8"
            y2="2"
            stroke="#FBBF24"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="-8"
            y1="6.5"
            x2="4"
            y2="6.5"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )
  }
}

export function LoginShowcaseCanvas() {
  const containerRef = useRef<HTMLElement>(null)
  const rawId = useId()
  const safeId = rawId.replace(/:/g, "")
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")

  useGSAP(
    () => {
      const FOCUS_CORNERS = [
        { selector: ".focus-corner-tl", dx: -1, dy: -1 },
        { selector: ".focus-corner-tr", dx: 1, dy: -1 },
        { selector: ".focus-corner-bl", dx: -1, dy: 1 },
        { selector: ".focus-corner-br", dx: 1, dy: 1 },
      ] as const

      if (prefersReducedMotion) {
        gsap.set(".orbit-rig", { opacity: 0, scale: 0.2, svgOrigin: "360 310" })
        gsap.set(".phone-core", { opacity: 0, scale: 0.2, svgOrigin: "360 310" })
        gsap.set(".energy-core", { opacity: 0, scale: 0.2, svgOrigin: "360 310" })
        gsap.set(".guide-ring-sonar-1, .guide-ring-sonar-2", { opacity: 0 })
        gsap.set(".hero-logo-group", { opacity: 1, scale: 1, svgOrigin: "360 310" })
        gsap.set(".hero-focus-corner", { x: 0, y: 0, opacity: 0.75 })
        gsap.set(".hero-focus-tick", { opacity: 0.55 })
        gsap.set(".stage-edge-glow", { opacity: 0.45 })
        return
      }

      gsap.set(".orbit-rig", {
        svgOrigin: "360 310",
        rotation: 0,
        scale: 1,
        opacity: 1,
      })
      gsap.set(".orbit-capsule-upright", {
        transformOrigin: "50% 50%",
        rotation: 0,
      })
      gsap.set(".connector-pulse", {
        opacity: 0,
        strokeDashoffset: ORBIT_RADIUS,
      })
      gsap.set(".phone-core", {
        svgOrigin: "360 310",
        scale: 1,
        opacity: 1,
      })
      gsap.set(".phone-telemetry-line", { strokeDashoffset: 48 })
      gsap.set(".guide-ring-inner-spin", { svgOrigin: "360 310", rotation: 0 })
      gsap.set(".guide-ring-outer", { svgOrigin: "360 310", rotation: 0 })
      gsap.set(".guide-ring-sonar-1, .guide-ring-sonar-2", {
        svgOrigin: "360 310",
        scale: 0.72,
        opacity: 0,
      })
      gsap.set(".energy-core", {
        svgOrigin: "360 310",
        scale: 0.15,
        opacity: 0,
      })
      gsap.set(".hero-logo-group", {
        svgOrigin: "360 310",
        scale: 0.72,
        opacity: 0,
      })
      FOCUS_CORNERS.forEach(({ selector, dx, dy }) => {
        gsap.set(selector, { x: dx * 36, y: dy * 26, opacity: 0 })
      })
      gsap.set(".hero-focus-tick", { opacity: 0 })
      gsap.set(".stage-edge-glow", { opacity: 0.2 })

      // Anéis de fundo continuamente pulsantes e rotativos (órbita + hero)
      gsap.fromTo(
        ".guide-ring-sonar-1",
        { scale: 0.72, opacity: 0.55, svgOrigin: "360 310" },
        {
          scale: 1.95,
          opacity: 0,
          duration: 3.2,
          repeat: -1,
          ease: "power1.out",
        }
      )
      gsap.fromTo(
        ".guide-ring-sonar-2",
        { scale: 0.72, opacity: 0.55, svgOrigin: "360 310" },
        {
          scale: 1.95,
          opacity: 0,
          duration: 3.2,
          delay: 1.6,
          immediateRender: false,
          repeat: -1,
          ease: "power1.out",
        }
      )
      gsap.to(".guide-ring-inner-spin", {
        rotation: 360,
        duration: 28,
        repeat: -1,
        ease: "none",
        svgOrigin: "360 310",
      })
      gsap.fromTo(
        ".guide-ring-inner",
        { scale: 0.91, opacity: 0.35, svgOrigin: "360 310" },
        {
          scale: 1.08,
          opacity: 0.9,
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      )
      gsap.fromTo(
        ".guide-ring-mid",
        { scale: 0.94, opacity: 0.42, svgOrigin: "360 310" },
        {
          scale: 1.065,
          opacity: 0.95,
          duration: 2.3,
          delay: 0.45,
          immediateRender: false,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      )
      gsap.to(".guide-ring-outer", {
        rotation: -360,
        duration: 36,
        repeat: -1,
        ease: "none",
        svgOrigin: "360 310",
      })
      gsap.fromTo(
        ".guide-ring-outer-pulse",
        { scale: 0.955, opacity: 0.4, svgOrigin: "360 310" },
        {
          scale: 1.05,
          opacity: 0.92,
          duration: 2.7,
          delay: 0.9,
          immediateRender: false,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      )

      gsap.fromTo(
        ".hero-halo",
        { scale: 0.85, opacity: 0.32, svgOrigin: "360 310" },
        {
          scale: 1.18,
          opacity: 0.72,
          duration: 2.1,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      )

      const tl = gsap.timeline({ repeat: -1 })

      const tweenFocusCorners = (
        spreadX: number,
        spreadY: number,
        vars: gsap.TweenVars,
        position: number
      ) => {
        FOCUS_CORNERS.forEach(({ selector, dx, dy }) => {
          tl.to(selector, { x: dx * spreadX, y: dy * spreadY, ...vars }, position)
        })
      }

      const addFocusPulse = (atTime: number) => {
        tweenFocusCorners(
          14,
          10,
          { opacity: 0.55, duration: 0.28, ease: "power2.out" },
          atTime
        )
        tl.to(
          ".hero-focus-tick",
          { opacity: 0.35, duration: 0.22, ease: "power1.out" },
          atTime
        )
        tweenFocusCorners(
          -6,
          -4,
          { opacity: 0.85, duration: 0.22, ease: "power3.inOut" },
          atTime + 0.28
        )
        tweenFocusCorners(
          0,
          0,
          { opacity: 1, duration: 0.18, ease: "back.out(2)" },
          atTime + 0.5
        )
        tl.to(
          ".hero-focus-tick",
          { opacity: 0.95, duration: 0.18, ease: "power2.out" },
          atTime + 0.5
        )
        tl.to(
          ".hero-focus-corner",
          { opacity: 0.8, duration: 0.24, ease: "power1.out" },
          atTime + 0.68
        )
        tl.to(
          ".hero-focus-tick",
          { opacity: 0.6, duration: 0.24, ease: "power1.out" },
          atTime + 0.68
        )
      }

      // Fase 1: Órbita Viva (~9.0s)
      tl.to(".orbit-rig", { rotation: 300, duration: 9, ease: "none" }, 0)
      tl.to(
        ".orbit-capsule-upright",
        { rotation: -300, duration: 9, ease: "none" },
        0
      )
      tl.to(
        ".phone-core",
        {
          scale: 1.035,
          duration: 2.25,
          repeat: 3,
          yoyo: true,
          ease: "sine.inOut",
        },
        0
      )
      tl.to(
        ".phone-telemetry-line",
        {
          strokeDashoffset: 0,
          stagger: 0.2,
          duration: 1.1,
          repeat: 5,
          yoyo: true,
          ease: "power1.inOut",
        },
        0.2
      )

      // Fase 2: Convergência e Fusão Vetorial (~1.8s: 9.0s -> 10.8s)
      tl.to(
        ".connector-pulse",
        {
          opacity: 0.95,
          strokeDashoffset: 0,
          duration: 0.45,
          ease: "power2.out",
        },
        9.0
      )
      tl.to(
        ".orbit-rig",
        {
          rotation: 450,
          scale: 0.08,
          opacity: 0,
          duration: 1.05,
          ease: "power3.in",
        },
        9.2
      )
      tl.to(
        ".orbit-capsule-upright",
        {
          rotation: -450,
          duration: 1.05,
          ease: "power3.in",
        },
        9.2
      )
      tl.to(
        ".phone-core",
        {
          scale: 0.12,
          opacity: 0,
          duration: 0.9,
          ease: "power3.in",
        },
        9.3
      )
      tl.to(
        ".energy-core",
        {
          scale: 1.45,
          opacity: 1,
          duration: 0.35,
          ease: "power2.out",
        },
        9.95
      )
      tl.to(
        ".energy-core",
        {
          scale: 2.35,
          opacity: 0,
          duration: 0.5,
          ease: "power2.out",
        },
        10.3
      )
      tl.to(
        ".hero-logo-group",
        {
          scale: 1,
          opacity: 1,
          duration: 0.6,
          ease: "back.out(1.25)",
        },
        10.2
      )
      tl.to(
        ".stage-edge-glow",
        {
          opacity: 0.85,
          duration: 0.6,
          ease: "power2.out",
        },
        10.2
      )

      // Abertura e travamento inicial das cantoneiras de foco óptico (AF Hunt & Lock)
      tweenFocusCorners(
        -8,
        -6,
        { opacity: 0.9, duration: 0.38, ease: "power3.out" },
        10.35
      )
      tweenFocusCorners(
        11,
        8,
        { opacity: 0.95, duration: 0.24, ease: "power2.inOut" },
        10.75
      )
      tweenFocusCorners(
        0,
        0,
        { opacity: 1, duration: 0.22, ease: "back.out(2.2)" },
        11.0
      )
      tl.to(
        ".hero-focus-tick",
        { opacity: 0.65, duration: 0.25, ease: "power2.out" },
        11.02
      )
      tl.to(
        ".hero-focus-corner",
        { opacity: 0.78, duration: 0.33, ease: "power1.out" },
        11.22
      )

      // Fase 3: Permanência da Marca por 10 Segundos (10.8s -> 20.8s) com refocos dinâmicos
      tl.to({}, { duration: 10 }, 10.8)
      addFocusPulse(13.6)
      addFocusPulse(16.4)
      addFocusPulse(18.8)

      // Fase 4: Dispersão e Retorno à Órbita (~1.8s: 20.8s -> 22.6s)
      tl.to(
        ".hero-logo-group",
        {
          scale: 0.72,
          opacity: 0,
          duration: 0.5,
          ease: "power3.in",
        },
        20.8
      )
      tweenFocusCorners(
        32,
        22,
        { opacity: 0, duration: 0.4, ease: "power2.in" },
        20.8
      )
      tl.to(
        ".hero-focus-tick",
        { opacity: 0, duration: 0.25, ease: "power2.in" },
        20.8
      )
      FOCUS_CORNERS.forEach(({ selector, dx, dy }) => {
        tl.set(selector, { x: dx * 36, y: dy * 26, opacity: 0 }, 21.25)
      })
      tl.to(
        ".stage-edge-glow",
        {
          opacity: 0.2,
          duration: 0.5,
          ease: "power2.in",
        },
        20.8
      )
      tl.fromTo(
        ".energy-core",
        { scale: 0.15, opacity: 0 },
        {
          scale: 1.35,
          opacity: 1,
          duration: 0.35,
          ease: "power2.out",
        },
        21.1
      )
      tl.to(
        ".energy-core",
        {
          scale: 0.15,
          opacity: 0,
          duration: 0.4,
          ease: "power2.in",
        },
        21.45
      )
      tl.set(".orbit-rig", { rotation: -90 }, 21.46)
      tl.set(".orbit-capsule-upright", { rotation: 90 }, 21.46)
      tl.set(
        ".connector-pulse",
        { opacity: 0, strokeDashoffset: ORBIT_RADIUS },
        21.46
      )
      tl.to(
        ".orbit-rig",
        {
          scale: 1,
          opacity: 1,
          rotation: 0,
          duration: 1.12,
          ease: "power3.out",
        },
        21.48
      )
      tl.to(
        ".orbit-capsule-upright",
        {
          rotation: 0,
          duration: 1.12,
          ease: "power3.out",
        },
        21.48
      )
      tl.to(
        ".phone-core",
        {
          scale: 1,
          opacity: 1,
          duration: 0.9,
          ease: "back.out(1.2)",
        },
        21.48
      )
    },
    { scope: containerRef, dependencies: [prefersReducedMotion] }
  )

  return (
    <aside
      ref={containerRef}
      data-sidebar="true"
      aria-hidden="true"
      className="hidden md:flex flex-1 relative overflow-hidden bg-[#060911] flex-col items-center justify-between p-8 lg:p-12 select-none"
    >
      {/* Fundo Deep Navy / Obsidian + Grid Arquitetônico + Orbes */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_75%_at_50%_48%,#0F172A_0%,#0B1120_52%,#060911_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_50%,#000_60%,transparent_100%)] opacity-60" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[440px] w-[440px] rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

      {/* Reflexos Luminosos Laterais */}
      <div className="stage-edge-glow pointer-events-none absolute inset-y-16 left-0 w-px bg-gradient-to-b from-transparent via-amber-400/70 to-transparent" />
      <div className="stage-edge-glow pointer-events-none absolute inset-y-16 right-0 w-px bg-gradient-to-b from-transparent via-amber-400/70 to-transparent" />

      {/* Cabeçalho Técnico Discreto */}
      <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400/80">
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Ecossistema MediPro
        </span>
        <span className="hidden lg:inline text-slate-500">
          PRECISION INDUSTRIAL SAAS
        </span>
      </div>

      {/* Palco SVG Vetorial */}
      <div className="relative z-10 flex-1 w-full max-w-[680px] flex items-center justify-center my-2">
        <svg
          viewBox="0 0 720 620"
          className="w-full h-auto max-h-[68dvh] overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient
              id={`${safeId}-amber`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            <linearGradient
              id={`${safeId}-phone-frame`}
              x1="302"
              y1="208"
              x2="418"
              y2="412"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#475569" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#1E293B" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.45" />
            </linearGradient>

            <radialGradient id={`${safeId}-energy`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="1" />
              <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${safeId}-halo`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#D97706" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#060911" stopOpacity="0" />
            </radialGradient>

            <filter
              id={`${safeId}-glow`}
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Camada 1: Anéis Técnicos CAD + Ondas Sonar Pulsantes */}
          <g className="guide-rings" opacity="0.92">
            <circle
              className="guide-ring-sonar-1"
              cx={CENTER_X}
              cy={CENTER_Y}
              r="130"
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeOpacity="0.6"
            />
            <circle
              className="guide-ring-sonar-2"
              cx={CENTER_X}
              cy={CENTER_Y}
              r="130"
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeOpacity="0.6"
            />
            <g className="guide-ring-inner-spin">
              <circle
                className="guide-ring-inner"
                cx={CENTER_X}
                cy={CENTER_Y}
                r="142"
                stroke="rgba(148, 163, 184, 0.24)"
                strokeWidth="1.25"
                strokeDasharray="4 6"
              />
            </g>
            <circle
              className="guide-ring-mid"
              cx={CENTER_X}
              cy={CENTER_Y}
              r={ORBIT_RADIUS}
              stroke="rgba(245, 158, 11, 0.34)"
              strokeWidth="1.5"
            />
            <g className="guide-ring-outer">
              <g className="guide-ring-outer-pulse">
                <circle
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  r="252"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="1"
                  strokeDasharray="8 12"
                />
                <line
                  x1={CENTER_X}
                  y1={CENTER_Y - 262}
                  x2={CENTER_X}
                  y2={CENTER_Y - 244}
                  stroke="#F59E0B"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                <line
                  x1={CENTER_X}
                  y1={CENTER_Y + 244}
                  x2={CENTER_X}
                  y2={CENTER_Y + 262}
                  stroke="#F59E0B"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                <line
                  x1={CENTER_X - 262}
                  y1={CENTER_Y}
                  x2={CENTER_X - 244}
                  y2={CENTER_Y}
                  stroke="#38BDF8"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <line
                  x1={CENTER_X + 244}
                  y1={CENTER_Y}
                  x2={CENTER_X + 262}
                  y2={CENTER_Y}
                  stroke="#38BDF8"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
              </g>
            </g>
          </g>

          {/* Camada 2: Rig Orbital (6 Cápsulas + Conectores) */}
          <g className="orbit-rig">
            {ORBIT_ITEMS.map((item) => {
              const rad = (item.angleDeg * Math.PI) / 180
              const nx = CENTER_X + ORBIT_RADIUS * Math.cos(rad)
              const ny = CENTER_Y + ORBIT_RADIUS * Math.sin(rad)

              return (
                <g key={item.id}>
                  {/* Linha guia pontilhada */}
                  <line
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={nx}
                    y2={ny}
                    stroke="rgba(148, 163, 184, 0.24)"
                    strokeWidth="1.25"
                    strokeDasharray="4 6"
                  />
                  {/* Linha energética âmbar animada na convergência */}
                  <line
                    className="connector-pulse"
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={nx}
                    y2={ny}
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray={ORBIT_RADIUS}
                    strokeDashoffset={ORBIT_RADIUS}
                  />

                  {/* Cápsula glassmorphism com âncora simétrica em (0, 0) para contra-rotação perfeita */}
                  <g transform={`translate(${nx.toFixed(2)}, ${ny.toFixed(2)})`}>
                    <g className="orbit-capsule-upright">
                      <rect
                        x="-56"
                        y="-56"
                        width="112"
                        height="112"
                        fill="transparent"
                        pointerEvents="none"
                      />
                      <rect
                        x="-34"
                        y="-34"
                        width="68"
                        height="68"
                        rx="18"
                        fill="rgba(15, 23, 42, 0.88)"
                        stroke="rgba(148, 163, 184, 0.34)"
                        strokeWidth="1.25"
                      />
                      <path
                        d="M-20 -33.5H20"
                        stroke="rgba(251, 191, 36, 0.5)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      {renderOrbitIcon(item.id)}
                      <text
                        x="0"
                        y="50"
                        textAnchor="middle"
                        fill="#CBD5E1"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                      >
                        {item.label}
                      </text>
                    </g>
                  </g>
                </g>
              )
            })}
          </g>

          {/* Camada 3: Smartphone Técnico Central */}
          <g className="phone-core">
            {/* Moldura externa */}
            <rect
              x="302"
              y="208"
              width="116"
              height="204"
              rx="22"
              fill="#0B1120"
              stroke={`url(#${safeId}-phone-frame)`}
              strokeWidth="2.5"
            />
            {/* Tela translúcida interna */}
            <rect
              x="309"
              y="216"
              width="102"
              height="188"
              rx="16"
              fill="#0F172A"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
            />
            {/* Alto-falante / ilha superior */}
            <rect
              x="342"
              y="223"
              width="36"
              height="4.5"
              rx="2.25"
              fill="#1E293B"
            />
            {/* Header da medição ativa */}
            <rect
              x="319"
              y="238"
              width="82"
              height="24"
              rx="6"
              fill="rgba(245, 158, 11, 0.14)"
              stroke="rgba(245, 158, 11, 0.4)"
              strokeWidth="1"
            />
            <circle cx="330" cy="250" r="3.5" fill="#FBBF24" />
            <line
              x1="339"
              y1="250"
              x2="389"
              y2="250"
              stroke="#FDE68A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Cartão de metragem em campo */}
            <rect
              x="319"
              y="272"
              width="82"
              height="52"
              rx="8"
              fill="rgba(30, 41, 59, 0.72)"
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth="1"
            />
            <text
              x="328"
              y="293"
              fill="#F8FAFC"
              fontSize="14"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              14,8 m²
            </text>
            <line
              className="phone-telemetry-line"
              x1="328"
              y1="305"
              x2="376"
              y2="305"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="48"
              strokeDashoffset="48"
            />
            <line
              className="phone-telemetry-line"
              x1="328"
              y1="314"
              x2="390"
              y2="314"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="62"
              strokeDashoffset="62"
            />

            {/* Linhas secundárias */}
            <rect
              x="319"
              y="334"
              width="82"
              height="28"
              rx="7"
              fill="rgba(15, 23, 42, 0.8)"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth="1"
            />
            <line
              className="phone-telemetry-line"
              x1="328"
              y1="344"
              x2="374"
              y2="344"
              stroke="#94A3B8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="48"
              strokeDashoffset="48"
            />
            <line
              className="phone-telemetry-line"
              x1="328"
              y1="352"
              x2="362"
              y2="352"
              stroke="#64748B"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="48"
              strokeDashoffset="48"
            />

            {/* Botão inferior simulado */}
            <rect
              x="319"
              y="372"
              width="82"
              height="20"
              rx="6"
              fill={`url(#${safeId}-amber)`}
            />
            <path
              d="M346 382H374"
              stroke="#0B1120"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>

          {/* Camada 4: Núcleo Luminoso de Fusão */}
          <g className="energy-core">
            <circle
              cx={CENTER_X}
              cy={CENTER_Y}
              r="76"
              fill={`url(#${safeId}-energy)`}
              filter={`url(#${safeId}-glow)`}
            />
            <circle
              cx={CENTER_X}
              cy={CENTER_Y}
              r="34"
              stroke="#FEF3C7"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
          </g>

          {/* Camada 5: Hero Logo MediPro (Permanência 10s + Foco Fotográfico AF) */}
          <g className="hero-logo-group">
            {/* Âncora simétrica expandida em torno de (360, 310) */}
            <rect
              x="80"
              y="170"
              width="560"
              height="280"
              fill="transparent"
              pointerEvents="none"
            />

            {/* Halo radial pulsante */}
            <circle
              className="hero-halo"
              cx={CENTER_X}
              cy={CENTER_Y}
              r="185"
              fill={`url(#${safeId}-halo)`}
            />

            {/* 4 cantoneiras de foco de câmera fotográfica (AF Viewfinder espaçado) */}
            <path
              className="hero-focus-corner focus-corner-tl"
              d="M112 240 V212 C112 208.7 114.7 206 118 206 H146"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="hero-focus-corner focus-corner-tr"
              d="M574 206 H602 C605.3 206 608 208.7 608 212 V240"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="hero-focus-corner focus-corner-bl"
              d="M112 380 V408 C112 411.3 114.7 414 118 414 H146"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="hero-focus-corner focus-corner-br"
              d="M574 414 H602 C605.3 414 608 411.3 608 408 V380"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Micro-marcas centrais da mira óptica */}
            <line
              className="hero-focus-tick"
              x1="354"
              y1="206"
              x2="366"
              y2="206"
              stroke="rgba(251, 191, 36, 0.55)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              className="hero-focus-tick"
              x1="354"
              y1="414"
              x2="366"
              y2="414"
              stroke="rgba(251, 191, 36, 0.55)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              className="hero-focus-tick"
              x1="112"
              y1="304"
              x2="112"
              y2="316"
              stroke="rgba(251, 191, 36, 0.55)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              className="hero-focus-tick"
              x1="608"
              y1="304"
              x2="608"
              y2="316"
              stroke="rgba(251, 191, 36, 0.55)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Emblema oficial MediPro em alta escala (esquadro + arco + ponto) */}
            <g transform="translate(184, 262)">
              <rect
                x="0"
                y="0"
                width="96"
                height="96"
                rx="24"
                fill={`url(#${safeId}-amber)`}
                filter={`url(#${safeId}-glow)`}
              />
              <rect
                x="2"
                y="2"
                width="92"
                height="92"
                rx="22"
                stroke="#FEF3C7"
                strokeOpacity="0.4"
                strokeWidth="1.5"
              />
              <path
                d="M27 67V29H39V55H67V67H27Z"
                fill="#0B1120"
              />
              <path
                d="M49 29C59.49 29 68 37.51 68 48"
                stroke="#0B1120"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <circle cx="67" cy="30.5" r="4.8" fill="#0B1120" />
            </g>

            {/* Wordmark tipográfico */}
            <text
              x="302"
              y="322"
              fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              fontSize="60"
              fontWeight="800"
              letterSpacing="-1.5"
            >
              <tspan fill="#F8FAFC">Medi</tspan>
              <tspan fill="#FBBF24">Pro</tspan>
            </text>
            <text
              x="304"
              y="350"
              fill="#94A3B8"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11.5"
              fontWeight="600"
              letterSpacing="2.4"
            >
              GESTÃO DE OBRAS &amp; MEDIÇÕES
            </text>
          </g>
        </svg>
      </div>

      {/* Rodapé Institucional */}
      <div className="relative z-10 w-full max-w-xl text-center space-y-3">
        <p className="font-display text-sm lg:text-base font-semibold text-slate-200 tracking-tight">
          Orçamentos, obras e medições sincronizados em tempo real.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Orçamentos Timbrados
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Medição em Campo
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Auditoria &amp; Margem
          </span>
        </div>
      </div>
    </aside>
  )
}
