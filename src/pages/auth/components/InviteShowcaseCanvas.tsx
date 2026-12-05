import { useId, useRef } from "react"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { useMediaQuery } from "@/hooks/useMediaQuery"

gsap.registerPlugin(useGSAP)

interface InviteShowcaseCanvasProps {
  companyName?: string
  roleLabel?: string
}

const CX = 380
const CY = 305
const TEAM_TRACK_LENGTH = 112
const MODULE_TRACK_LENGTH = 239

interface StaticTeamNode {
  id: string
  role: string
  sublabel: string
  cx: number
  cy: number
  accent: string
  trackPath: string
}

const STATIC_TEAM_NODES: StaticTeamNode[] = [
  {
    id: "gestor",
    role: "Gestor",
    sublabel: "Ativo no hub",
    cx: 242,
    cy: 198,
    accent: "#F59E0B",
    trackPath: "M 242 220 V 262 H 312",
  },
  {
    id: "supervisor",
    role: "Supervisor",
    sublabel: "Ativo no hub",
    cx: 518,
    cy: 198,
    accent: "#38BDF8",
    trackPath: "M 518 220 V 262 H 448",
  },
  {
    id: "membro",
    role: "Membro",
    sublabel: "Ativo no hub",
    cx: 242,
    cy: 412,
    accent: "#10B981",
    trackPath: "M 242 390 V 348 H 312",
  },
]

const NEW_MEMBER_NODE = {
  cx: 518,
  cy: 412,
  trackPath: "M 518 390 V 348 H 448",
}

interface ModuleCardSpec {
  id: string
  title: string
  subtitle: string
  cx: number
  cy: number
  color: string
  trackPath: string
}

const MODULE_CARDS: ModuleCardSpec[] = [
  {
    id: "catalogo",
    title: "Catálogo Compartilhado",
    subtitle: "Serviços e unidades",
    cx: 124,
    cy: 104,
    color: "#F59E0B",
    trackPath: "M 342 237 V 104 H 236",
  },
  {
    id: "orcamentos",
    title: "Orçamentos Colaborativos",
    subtitle: "Proposta e aprovação",
    cx: 636,
    cy: 104,
    color: "#38BDF8",
    trackPath: "M 418 237 V 104 H 524",
  },
  {
    id: "projetos",
    title: "Projetos & Obras",
    subtitle: "Pastas e escopo ativo",
    cx: 124,
    cy: 506,
    color: "#10B981",
    trackPath: "M 342 373 V 506 H 236",
  },
  {
    id: "medicoes",
    title: "Medições em Campo",
    subtitle: "Checklist em tempo real",
    cx: 636,
    cy: 506,
    color: "#FBBF24",
    trackPath: "M 418 373 V 506 H 524",
  },
]

function truncateLabel(value: string | undefined, maxLen: number): string {
  const clean = value?.trim() || ""
  if (!clean) return ""
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean
}

function renderModuleIcon(id: string) {
  switch (id) {
    case "catalogo":
      return (
        <g>
          <rect
            x="-13"
            y="-12"
            width="26"
            height="24"
            rx="4"
            fill="rgba(245, 158, 11, 0.14)"
            stroke="#FBBF24"
            strokeWidth="1.75"
          />
          <line x1="-13" y1="-4" x2="13" y2="-4" stroke="#FBBF24" strokeWidth="1.5" />
          <line x1="-2" y1="-4" x2="-2" y2="12" stroke="rgba(251, 191, 36, 0.5)" strokeWidth="1.3" />
          <line x1="-9" y1="2" x2="-5" y2="2" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="2" y1="2" x2="9" y2="2" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="-9" y1="7" x2="-5" y2="7" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="2" y1="7" x2="7" y2="7" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )

    case "orcamentos":
      return (
        <g>
          <path
            d="M-10 -13H4L10 -7V13H-10V-13Z"
            fill="rgba(56, 189, 248, 0.14)"
            stroke="#38BDF8"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M4 -13V-7H10" stroke="#38BDF8" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="-6" y1="-2" x2="5" y2="-2" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="-6" y1="3" x2="2" y2="3" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="5.5" cy="8.5" r="4.8" fill="#10B981" />
          <path
            d="M3.4 8.5L4.9 10L7.7 7"
            stroke="#060911"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )

    case "projetos":
      return (
        <g>
          <path
            d="M-13 -9C-13 -10.6 -11.7 -12 -10 -12H-3L0 -8H10C11.7 -8 13 -6.7 13 -5V9C13 10.7 11.7 12 10 12H-10C-11.7 12 -13 10.7 -13 9V-9Z"
            fill="rgba(16, 185, 129, 0.14)"
            stroke="#34D399"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <line x1="-8" y1="1" x2="8" y2="1" stroke="#34D399" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="-8" y1="6" x2="4" y2="6" stroke="#94A3B8" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )

    case "medicoes":
    default:
      return (
        <g>
          <rect
            x="-11"
            y="-11"
            width="22"
            height="24"
            rx="3.5"
            fill="rgba(251, 191, 36, 0.12)"
            stroke="#FBBF24"
            strokeWidth="1.75"
          />
          <rect x="-5" y="-14" width="10" height="4.5" rx="2" fill="#F59E0B" />
          <path
            d="M-6 -1.5L-4 0.5L-1 -3"
            stroke="#10B981"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="2" y1="-1" x2="7" y2="-1" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M-6 5.5L-4 7.5L-1 4"
            stroke="#10B981"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="2" y1="6" x2="7" y2="6" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
  }
}

export function InviteShowcaseCanvas({
  companyName,
  roleLabel,
}: InviteShowcaseCanvasProps) {
  const containerRef = useRef<HTMLElement>(null)
  const rawId = useId()
  const safeId = rawId.replace(/:/g, "")
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")

  const workspaceLabel = truncateLabel(companyName, 14).toUpperCase() || "WORKSPACE"
  const newMemberTitle = truncateLabel(roleLabel, 13) || "Novo Membro"

  useGSAP(
    () => {
      if (prefersReducedMotion) {
        gsap.set(".new-member-node", { x: 0, y: 0, scale: 1, opacity: 1 })
        gsap.set(".track-new-member", { strokeDashoffset: 0, opacity: 1 })
        gsap.set(".new-member-check", { scale: 1, opacity: 1 })
        gsap.set(".sync-wave-1, .sync-wave-2", { opacity: 0 })
        gsap.set(".hub-shine", { x: -160, opacity: 0 })
        gsap.set(".invite-edge-glow", { opacity: 0.65 })
        MODULE_CARDS.forEach((_, index) => {
          gsap.set(`.track-mod-${index}`, { strokeDashoffset: 0, opacity: 0.9 })
          gsap.set(`.module-glow-${index}`, { opacity: 0.85 })
          gsap.set(`.module-check-${index}`, { scale: 1, opacity: 1 })
        })
        return
      }

      gsap.set(".hub-core", { svgOrigin: `${CX} ${CY}`, scale: 1 })
      gsap.set(".sync-ring-outer", { svgOrigin: `${CX} ${CY}`, rotation: 0 })
      gsap.set(".sync-wave-1, .sync-wave-2", {
        svgOrigin: `${CX} ${CY}`,
        scale: 0.72,
        opacity: 0,
      })
      gsap.set(".new-member-node", {
        svgOrigin: `${NEW_MEMBER_NODE.cx} ${NEW_MEMBER_NODE.cy}`,
        x: 56,
        y: 16,
        scale: 0.86,
        opacity: 0.35,
      })
      gsap.set(".new-member-check", {
        svgOrigin: `${NEW_MEMBER_NODE.cx + 52} ${NEW_MEMBER_NODE.cy - 20}`,
        scale: 0.4,
        opacity: 0,
      })
      gsap.set(".track-new-member", {
        strokeDashoffset: TEAM_TRACK_LENGTH,
        opacity: 0,
      })
      gsap.set(".team-node-ring", { opacity: 0.45 })
      gsap.set(".hub-shine", { x: -170, opacity: 0 })
      gsap.set(".invite-edge-glow", { opacity: 0.25 })

      MODULE_CARDS.forEach((mod, index) => {
        gsap.set(`.track-mod-${index}`, {
          strokeDashoffset: MODULE_TRACK_LENGTH,
          opacity: 0,
        })
        gsap.set(`.module-card-${index}`, {
          svgOrigin: `${mod.cx} ${mod.cy}`,
          y: 0,
        })
        gsap.set(`.module-glow-${index}`, { opacity: 0 })
        gsap.set(`.module-check-${index}`, {
          svgOrigin: `${mod.cx + 96} ${mod.cy - 28}`,
          scale: 0.4,
          opacity: 0,
        })
      })

      // Loops ambientais contínuos do Hub
      gsap.fromTo(
        ".hub-halo",
        { scale: 0.9, opacity: 0.35, svgOrigin: `${CX} ${CY}` },
        {
          scale: 1.14,
          opacity: 0.72,
          duration: 2.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      )
      gsap.to(".sync-ring-outer", {
        rotation: 360,
        duration: 42,
        repeat: -1,
        ease: "none",
        svgOrigin: `${CX} ${CY}`,
      })

      const tl = gsap.timeline({ repeat: -1 })

      // Fase 1 — Conexão ao Workspace (~2.2s)
      tl.to(
        ".new-member-node",
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 1.05,
          ease: "power3.out",
        },
        0
      )
      tl.to(
        ".track-new-member",
        {
          strokeDashoffset: 0,
          opacity: 1,
          duration: 0.75,
          ease: "power2.out",
        },
        0.75
      )
      tl.to(
        ".new-member-check",
        {
          scale: 1,
          opacity: 1,
          duration: 0.4,
          ease: "back.out(2.2)",
        },
        1.25
      )
      tl.fromTo(
        ".sync-wave-1",
        { scale: 0.72, opacity: 0.7 },
        {
          scale: 2.15,
          opacity: 0,
          duration: 1.35,
          ease: "power2.out",
        },
        1.2
      )
      tl.fromTo(
        ".sync-wave-2",
        { scale: 0.72, opacity: 0.65 },
        {
          scale: 2.15,
          opacity: 0,
          duration: 1.35,
          ease: "power2.out",
        },
        1.5
      )
      tl.to(
        ".hub-core",
        {
          scale: 1.05,
          duration: 0.3,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        },
        1.2
      )

      // Fase 2 — Sincronização dos Módulos (2.2s -> 8.2s)
      MODULE_CARDS.forEach((_, index) => {
        const at = 2.2 + index * 1.15
        tl.to(
          `.track-mod-${index}`,
          {
            strokeDashoffset: 0,
            opacity: 0.95,
            duration: 0.7,
            ease: "power2.out",
          },
          at
        )
        tl.to(
          `.module-card-${index}`,
          {
            y: -6,
            duration: 0.9,
            yoyo: true,
            repeat: 1,
            ease: "sine.inOut",
          },
          at + 0.3
        )
        tl.to(
          `.module-glow-${index}`,
          {
            opacity: 0.95,
            duration: 0.45,
            ease: "power2.out",
          },
          at + 0.35
        )
        tl.to(
          `.module-check-${index}`,
          {
            scale: 1,
            opacity: 1,
            duration: 0.35,
            ease: "back.out(2)",
          },
          at + 0.45
        )
      })

      tl.to(
        ".team-node-ring",
        {
          opacity: 0.88,
          stagger: 0.35,
          duration: 0.55,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        },
        2.6
      )

      // Fase 3 — Pulso de Unidade e Permanência (8.2s -> 14.2s)
      tl.to(
        ".invite-edge-glow",
        { opacity: 0.85, duration: 0.6, ease: "power2.out" },
        8.2
      )
      tl.fromTo(
        ".hub-shine",
        { x: -170, opacity: 0 },
        { x: 185, opacity: 0.85, duration: 1.15, ease: "power2.inOut" },
        8.6
      )
      tl.to(".hub-shine", { opacity: 0, duration: 0.15 }, 9.65)
      tl.fromTo(
        ".hub-shine",
        { x: -170, opacity: 0 },
        { x: 185, opacity: 0.75, duration: 1.15, ease: "power2.inOut" },
        11.6
      )
      tl.to(".hub-shine", { opacity: 0, duration: 0.15 }, 12.65)

      MODULE_CARDS.forEach((_, index) => {
        tl.to(
          `.module-card-${index}`,
          {
            y: -3,
            duration: 2.2,
            yoyo: true,
            repeat: 1,
            ease: "sine.inOut",
          },
          8.8
        )
      })

      // Janela de permanência estável até 14.2s
      tl.to({}, { duration: 6 }, 8.2)

      // Retorno suave ao início do ciclo (14.2s -> 14.9s)
      tl.to(
        ".track-new-member, .module-glow-0, .module-glow-1, .module-glow-2, .module-glow-3",
        { opacity: 0, duration: 0.5, ease: "power2.in" },
        14.2
      )
      tl.to(
        ".track-mod-0, .track-mod-1, .track-mod-2, .track-mod-3",
        { opacity: 0, duration: 0.5, ease: "power2.in" },
        14.2
      )
      tl.to(
        ".new-member-check, .module-check-0, .module-check-1, .module-check-2, .module-check-3",
        { scale: 0.4, opacity: 0, duration: 0.35, ease: "power2.in" },
        14.2
      )
      tl.to(
        ".invite-edge-glow",
        { opacity: 0.25, duration: 0.5, ease: "power2.in" },
        14.2
      )
      tl.to(
        ".new-member-node",
        {
          x: 56,
          y: 16,
          scale: 0.86,
          opacity: 0.35,
          duration: 0.65,
          ease: "power2.inOut",
        },
        14.25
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
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_78%_68%_at_50%_50%,#000_60%,transparent_100%)] opacity-60" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-8 right-10 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="pointer-events-none absolute top-10 left-10 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

      {/* Reflexos Luminosos Laterais */}
      <div className="invite-edge-glow pointer-events-none absolute inset-y-16 left-0 w-px bg-gradient-to-b from-transparent via-amber-400/70 to-transparent" />
      <div className="invite-edge-glow pointer-events-none absolute inset-y-16 right-0 w-px bg-gradient-to-b from-transparent via-emerald-400/60 to-transparent" />

      {/* Cabeçalho Técnico */}
      <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400/80">
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Workspace Colaborativo
        </span>
        <span className="hidden lg:inline text-slate-500">
          EQUIPE &amp; OPERAÇÕES EM TEMPO REAL
        </span>
      </div>

      {/* Palco Vetorial SVG */}
      <div className="relative z-10 flex-1 w-full max-w-[740px] flex items-center justify-center my-2">
        <svg
          viewBox="0 0 760 620"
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
              id={`${safeId}-hub-border`}
              x1="312"
              y1="237"
              x2="448"
              y2="373"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#475569" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.7" />
            </linearGradient>

            <linearGradient
              id={`${safeId}-new-track`}
              x1="518"
              y1="390"
              x2="448"
              y2="348"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>

            <radialGradient id={`${safeId}-hub-halo`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.4" />
              <stop offset="55%" stopColor="#10B981" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#060911" stopOpacity="0" />
            </radialGradient>

            <linearGradient
              id={`${safeId}-shine`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <clipPath id={`${safeId}-hub-clip`}>
              <rect x="312" y="237" width="136" height="136" rx="28" />
            </clipPath>
          </defs>

          {/* Camada 1: Anéis de Sincronização & Halo Central */}
          <g>
            <circle
              className="hub-halo"
              cx={CX}
              cy={CY}
              r="165"
              fill={`url(#${safeId}-hub-halo)`}
            />
            <circle
              className="sync-ring-inner"
              cx={CX}
              cy={CY}
              r="108"
              stroke="rgba(148, 163, 184, 0.18)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
            <g className="sync-ring-outer">
              <circle
                cx={CX}
                cy={CY}
                r="176"
                stroke="rgba(245, 158, 11, 0.18)"
                strokeWidth="1.25"
                strokeDasharray="10 14"
              />
              <circle cx={CX} cy={CY - 176} r="3" fill="#F59E0B" fillOpacity="0.65" />
              <circle cx={CX} cy={CY + 176} r="3" fill="#10B981" fillOpacity="0.65" />
            </g>
            <circle
              className="sync-wave-1"
              cx={CX}
              cy={CY}
              r="86"
              stroke="#10B981"
              strokeWidth="2"
            />
            <circle
              className="sync-wave-2"
              cx={CX}
              cy={CY}
              r="86"
              stroke="#F59E0B"
              strokeWidth="1.75"
            />
          </g>

          {/* Camada 2: Trilhas de Circuito Vetorial */}
          <g>
            {/* Trilhas base para os 4 módulos */}
            {MODULE_CARDS.map((mod, index) => (
              <g key={`track-${mod.id}`}>
                <path
                  d={mod.trackPath}
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="1.5"
                  strokeDasharray="4 5"
                />
                <path
                  className={`track-mod-${index}`}
                  d={mod.trackPath}
                  stroke={mod.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={MODULE_TRACK_LENGTH}
                  strokeDashoffset={MODULE_TRACK_LENGTH}
                />
              </g>
            ))}

            {/* Trilhas dos 3 membros já conectados */}
            {STATIC_TEAM_NODES.map((node) => (
              <path
                key={`node-track-${node.id}`}
                d={node.trackPath}
                stroke={node.accent}
                strokeOpacity="0.45"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Trilha base + pulso do Novo Membro */}
            <path
              d={NEW_MEMBER_NODE.trackPath}
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="1.6"
              strokeDasharray="4 5"
              strokeLinejoin="round"
            />
            <path
              className="track-new-member"
              d={NEW_MEMBER_NODE.trackPath}
              stroke={`url(#${safeId}-new-track)`}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={TEAM_TRACK_LENGTH}
              strokeDashoffset={TEAM_TRACK_LENGTH}
            />
          </g>

          {/* Camada 3: Hub Central do Workspace */}
          <g className="hub-core">
            <rect
              x="312"
              y="237"
              width="136"
              height="136"
              rx="28"
              fill="#0B1120"
              stroke={`url(#${safeId}-hub-border)`}
              strokeWidth="2.2"
            />
            <rect
              x="318"
              y="243"
              width="124"
              height="124"
              rx="22"
              fill="#0F172A"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
            />

            {/* Emblema oficial MediPro centralizado */}
            <g transform="translate(350, 261)">
              <rect
                x="0"
                y="0"
                width="60"
                height="60"
                rx="15"
                fill={`url(#${safeId}-amber)`}
              />
              <path d="M17 42V18H24.5V34.5H42V42H17Z" fill="#0B1120" />
              <path
                d="M31 18C37.6 18 43 23.4 43 30"
                stroke="#0B1120"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <circle cx="42" cy="19" r="3" fill="#0B1120" />
            </g>

            {/* Nome do Workspace no Hub */}
            <text
              x={CX}
              y="340"
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              letterSpacing="0.7"
            >
              {workspaceLabel}
            </text>
            <text
              x={CX}
              y="354"
              textAnchor="middle"
              fill="#10B981"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.2"
            >
              HUB SINCRONIZADO
            </text>

            {/* Brilho especular contido apenas no Hub */}
            <g clipPath={`url(#${safeId}-hub-clip)`}>
              <g className="hub-shine">
                <rect
                  x="312"
                  y="215"
                  width="58"
                  height="180"
                  transform="skewX(-22)"
                  fill={`url(#${safeId}-shine)`}
                />
              </g>
            </g>
          </g>

          {/* Camada 4: Nós da Equipe */}
          <g>
            {STATIC_TEAM_NODES.map((node) => (
              <g
                key={node.id}
                transform={`translate(${node.cx}, ${node.cy})`}
              >
                <rect
                  className="team-node-ring"
                  x="-55"
                  y="-22"
                  width="110"
                  height="44"
                  rx="14"
                  fill="rgba(15, 23, 42, 0.9)"
                  stroke={node.accent}
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
                <circle cx="-35" cy="0" r="11" fill={node.accent} fillOpacity="0.16" />
                <circle cx="-35" cy="-2.5" r="3.2" fill={node.accent} />
                <path
                  d="M-40.5 6C-40.5 3 -38 1.5 -35 1.5C-32 1.5 -29.5 3 -29.5 6"
                  stroke={node.accent}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <text
                  x="-17"
                  y="-2"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                >
                  {node.role}
                </text>
                <text
                  x="-17"
                  y="11"
                  fill="#94A3B8"
                  fontSize="8.5"
                  fontWeight="500"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.sublabel}
                </text>
                <circle cx="42" cy="-11" r="3" fill="#10B981" />
              </g>
            ))}

            {/* 4º Nó Dinâmico — Novo Membro entrando na rede */}
            <g className="new-member-node">
              <g transform={`translate(${NEW_MEMBER_NODE.cx}, ${NEW_MEMBER_NODE.cy})`}>
                <rect
                  x="-55"
                  y="-22"
                  width="110"
                  height="44"
                  rx="14"
                  fill="rgba(15, 23, 42, 0.95)"
                  stroke="#F59E0B"
                  strokeOpacity="0.75"
                  strokeWidth="1.5"
                />
                <circle cx="-35" cy="0" r="11" fill="rgba(245, 158, 11, 0.2)" />
                <circle cx="-35" cy="-2.5" r="3.2" fill="#FBBF24" />
                <path
                  d="M-40.5 6C-40.5 3 -38 1.5 -35 1.5C-32 1.5 -29.5 3 -29.5 6"
                  stroke="#FBBF24"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <text
                  x="-17"
                  y="-2"
                  fill="#FEF3C7"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                >
                  {newMemberTitle}
                </text>
                <text
                  x="-17"
                  y="11"
                  fill="#10B981"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  NOVO ACESSO
                </text>
              </g>
              <g
                className="new-member-check"
                transform={`translate(${NEW_MEMBER_NODE.cx + 52}, ${NEW_MEMBER_NODE.cy - 20})`}
              >
                <circle cx="0" cy="0" r="7" fill="#10B981" />
                <path
                  d="M-3 0.2L-1 2.2L3.2 -2"
                  stroke="#060911"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>

          {/* Camada 5: 4 Módulos Compartilhados em Fluxo */}
          <g>
            {MODULE_CARDS.map((mod, index) => (
              <g key={mod.id} className={`module-card-${index}`}>
                <g transform={`translate(${mod.cx}, ${mod.cy})`}>
                  {/* Cartão base glassmorphism */}
                  <rect
                    x="-112"
                    y="-43"
                    width="224"
                    height="86"
                    rx="16"
                    fill="rgba(15, 23, 42, 0.88)"
                    stroke="rgba(148, 163, 184, 0.26)"
                    strokeWidth="1.25"
                  />
                  {/* Realce animado na chegada do pulso */}
                  <rect
                    className={`module-glow-${index}`}
                    x="-112"
                    y="-43"
                    width="224"
                    height="86"
                    rx="16"
                    fill="none"
                    stroke={mod.color}
                    strokeWidth="1.8"
                  />
                  {/* Caixa do ícone */}
                  <rect
                    x="-100"
                    y="-20"
                    width="40"
                    height="40"
                    rx="10"
                    fill="rgba(30, 41, 59, 0.85)"
                    stroke="rgba(148, 163, 184, 0.2)"
                    strokeWidth="1"
                  />
                  <g transform="translate(-80, 0)">{renderModuleIcon(mod.id)}</g>
                  {/* Textos */}
                  <text
                    x="-50"
                    y="-3"
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                  >
                    {mod.title}
                  </text>
                  <text
                    x="-50"
                    y="15"
                    fill="#94A3B8"
                    fontSize="10"
                    fontWeight="500"
                    fontFamily="Inter, sans-serif"
                  >
                    {mod.subtitle}
                  </text>
                </g>

                {/* Selo check esmeralda no canto superior direito do cartão */}
                <g
                  className={`module-check-${index}`}
                  transform={`translate(${mod.cx + 96}, ${mod.cy - 28})`}
                >
                  <circle cx="0" cy="0" r="8.5" fill="#10B981" />
                  <path
                    d="M-3.5 0.2L-1 2.7L3.8 -2.3"
                    stroke="#060911"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Rodapé Institucional */}
      <div className="relative z-10 w-full max-w-xl text-center space-y-3">
        <p className="font-display text-sm lg:text-base font-semibold text-slate-200 tracking-tight">
          Sua equipe, catálogos e medições conectados em um único workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Permissões por Papel
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Catálogo Unificado
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
            Sincronização em Tempo Real
          </span>
        </div>
      </div>
    </aside>
  )
}
