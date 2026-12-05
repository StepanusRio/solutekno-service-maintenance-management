import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  AnimatedBackground,
  Floating3DCardsStage,
  KineticHeader,
  ProgressFooter,
  SceneTransitionWrapper,
  WorkflowIllustrationScene,
} from './components/MotionPrimitives';
import {
  RichModuleSplitStage,
  type RichModuleSpec,
} from './components/RichModuleScenes';

type DemoScene =
  | {
      kind: 'hero' | 'workflow' | 'outro';
      badge: string;
      title: string;
      subtitle: string;
      chapter: string;
      durationFrames: number;
    }
  | ({ kind: 'module' } & RichModuleSpec);

const MAIN_SCENES: DemoScene[] = [
  {
    kind: 'hero',
    badge: 'Solutekno · Business Software Specialist',
    title: 'Service & Maintenance Management (SSM)',
    subtitle:
      'Complete module-by-module walkthrough: work orders, asset readiness, role-based execution, and live operational analytics.',
    chapter: '01 / Introduction',
    durationFrames: 240,
  },
  {
    kind: 'workflow',
    badge: 'End-to-End Lifecycle',
    title: 'One Accountable Maintenance Workflow',
    subtitle:
      'From initial fault report to technician execution and manager verification.',
    chapter: '02 / Operational Workflow',
    durationFrames: 330,
  },
  {
    kind: 'module',
    moduleCode: 'Module 01 · Auth, RBAC & Security',
    badge: 'Security & Access Control',
    title: 'Role-Based Portal, Profile & Error Fallbacks',
    subtitle:
      'Strict permission boundaries across 4 operational roles with self-service password security.',
    chapter: '03 / Module: Auth, Profile & Error Fallbacks',
    visualKind: 'auth-rbac',
    screenshot: 'screenshots/01-login-portal.png',
    features: [
      {
        title: 'Cookie-Based JWT & Refresh Rotation',
        tag: 'HTTP-Only',
        detail:
          'Protected routes with automatic token refresh and @Throttle brute-force protection.',
      },
      {
        title: 'Self-Service Password Change (/profile)',
        tag: 'Token Rotation',
        detail:
          'Any user can update their password; increments tokenVersion to revoke stale sessions.',
      },
      {
        title: 'Production Error Fallbacks (401–502)',
        tag: 'UX Hardened',
        detail:
          'Dedicated fallback views for 401, 403, 404, 429, 500, and 502 plus invalid UUID 404 routing.',
      },
    ],
    durationFrames: 540,
  },
  {
    kind: 'module',
    moduleCode: 'Module 02 · Operational Dashboard',
    badge: 'Real-Time Visibility',
    title: 'KPI Metrics, Interactive Charts & Aging Monitor',
    subtitle:
      'Live Recharts visualizations powered by Asia/Jakarta time-bucketed queries.',
    chapter: '04 / Module: Dashboard & Charts',
    visualKind: 'dashboard-kpi',
    screenshot: 'screenshots/02-dashboard-overview.png',
    features: [
      {
        title: '10 Operational KPIs',
        tag: 'M7 Verified',
        detail:
          'Total Cohort, Active Backlog, Overdue, Completion Rate, Cancelled Rate, Avg Response & Resolution Time.',
      },
      {
        title: 'Interactive Drill-Down Charts',
        tag: 'Recharts',
        detail:
          'Click Status Donut slices or Priority/Category bars to jump directly to filtered Work Orders.',
      },
      {
        title: 'Backlog Aging Monitor (0-1d to >14d)',
        tag: 'SLA Watch',
        detail:
          'Spot aging active tickets early alongside Asset Condition breakdown.',
      },
    ],
    durationFrames: 600,
  },
  {
    kind: 'module',
    moduleCode: 'Module 03 · Work Order Lifecycle',
    badge: 'Core Ticketing Engine',
    title: 'Work Orders, Kanban & Immutable Audit Trail',
    subtitle:
      'Every ticket follows validated status transitions with chronological activity logs.',
    chapter: '05 / Module: Work Orders & Audit Trail',
    visualKind: 'wo-lifecycle',
    screenshot: 'screenshots/05-work-order-detail.png',
    features: [
      {
        title: 'Sequential Ticket Numbering & Table/Kanban',
        tag: 'WO-YYYY-NNNNNN',
        detail:
          'Auto-generated ticket numbers with multi-facet search, priority/status filters, and Kanban view.',
      },
      {
        title: 'Enforced Workflow Transitions',
        tag: 'State Machine',
        detail:
          'OPEN -> ASSIGNED -> IN_PROGRESS <-> ON_HOLD -> RESOLVED -> CLOSED (or CANCELLED with reason).',
      },
      {
        title: 'Chronological Activity Timeline',
        tag: 'Audit Log',
        detail:
          'Records CREATED, ASSIGNED, STATUS_CHANGED, and field inspection notes with actor attribution.',
      },
    ],
    durationFrames: 600,
  },
  {
    kind: 'module',
    moduleCode: 'Module 04 · Technician My Work',
    badge: 'Field Execution',
    title: 'Focused Technician Queue & Resolution',
    subtitle:
      'Technicians see only their assigned workload and submit verified resolution summaries.',
    chapter: '06 / Module: My Work',
    visualKind: 'my-work',
    screenshot: 'screenshots/08-my-work-technician.png',
    features: [
      {
        title: 'Technician-Scoped Queue (/my-work)',
        tag: 'Role Scoped',
        detail:
          'Filters out unrelated tickets so technicians focus strictly on assigned tasks.',
      },
      {
        title: 'Field Notes & Pause/Resume (ON_HOLD)',
        tag: 'Traceable',
        detail:
          'Log inspection findings and pause work when awaiting spare parts without losing history.',
      },
      {
        title: 'Mandatory Resolution Summary',
        tag: 'Quality Gate',
        detail:
          'Requires a verified resolution summary before transitioning a ticket to RESOLVED.',
      },
    ],
    durationFrames: 540,
  },
  {
    kind: 'module',
    moduleCode: 'Module 05 · Asset Register',
    badge: 'Equipment Inventory',
    title: 'Asset Condition & Maintenance History',
    subtitle:
      'Link work orders directly to physical equipment across building locations.',
    chapter: '07 / Module: Assets',
    visualKind: 'assets-health',
    screenshot: 'screenshots/06-assets-inventory.png',
    features: [
      {
        title: 'Structured Asset Catalog',
        tag: 'Asset Code',
        detail:
          'Track HVAC, Electrical, IT Infrastructure, and Plumbing equipment by code, category, and location.',
      },
      {
        title: 'Condition Readiness Badges',
        tag: 'Health State',
        detail:
          'Live status across OPERATIONAL, NEEDS_MAINTENANCE, and OUT_OF_SERVICE.',
      },
      {
        title: 'Per-Asset Work Order History (/assets/[id])',
        tag: 'Traceability',
        detail:
          'Inspect all historical and active maintenance tickets tied to a specific asset.',
      },
    ],
    durationFrames: 540,
  },
  {
    kind: 'module',
    moduleCode: 'Module 06 · Reports & CSV Export',
    badge: 'Performance & Compliance',
    title: 'Workload Attribution & Filtered CSV Export',
    subtitle:
      'Accurate historical reporting using RESOLVED-time assignment snapshots.',
    chapter: '08 / Module: Reports & Export',
    visualKind: 'reports-snapshot',
    screenshot: 'screenshots/07-reports-analytics.png',
    features: [
      {
        title: 'Team & Technician Workload Charts',
        tag: 'Active vs Resolved',
        detail:
          'Compare active, overdue, and resolved counts plus average resolution time per team/technician.',
      },
      {
        title: 'M7.4 Snapshot Attribution',
        tag: 'Accurate History',
        detail:
          'Captures team and assignee at RESOLVED transition so later reassignments do not distort history.',
      },
      {
        title: 'Formula-Safe CSV Export',
        tag: 'UTF-8 CSV',
        detail:
          'Export filtered work order reports with formula-injection neutralization.',
      },
    ],
    durationFrames: 540,
  },
  {
    kind: 'module',
    moduleCode: 'Module 07 · Master Data Admin',
    badge: 'System Administration',
    title: 'Users, Teams & Problem Categories',
    subtitle:
      'Admin-only master data management with self-deactivation and role guards.',
    chapter: '09 / Module: Administration',
    visualKind: 'admin-master',
    screenshot: 'screenshots/04-work-orders-list.png',
    features: [
      {
        title: 'User & Role Management (/administration/users)',
        tag: 'ADMIN Only',
        detail:
          'Create accounts, assign roles/teams, and toggle active status with last-admin protection.',
      },
      {
        title: 'Maintenance Teams (/administration/teams)',
        tag: 'Dispatch Units',
        detail:
          'Organize technicians into specialized teams (e.g., HVAC & Mechanical, IT & Electrical).',
      },
      {
        title: 'Problem Categories (/administration/categories)',
        tag: 'Standardized',
        detail:
          'Maintain clean taxonomy for work orders, assets, and analytics breakdown.',
      },
    ],
    durationFrames: 300,
  },
  {
    kind: 'outro',
    badge: 'Solutekno · PT Prima Teknik Demo',
    title: 'Schedule a Live Walkthrough',
    subtitle:
      'Simulated dataset: PT Prima Teknik. Contact Solutekno for tailored discovery & deployment.',
    chapter: '10 / Next Steps',
    durationFrames: 270,
  },
];

function SceneRenderer({
  scene,
  totalFrames,
  globalFrame,
}: {
  scene: DemoScene;
  totalFrames: number;
  globalFrame: number;
}) {
  return (
    <SceneTransitionWrapper durationFrames={scene.durationFrames}>
      <AbsoluteFill
        style={{
          padding: '38px 52px 26px',
          fontFamily: 'Inter, system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <KineticHeader
          badge={scene.badge}
          title={scene.title}
          subtitle={scene.subtitle}
        />

        {scene.kind === 'module' ? (
          <RichModuleSplitStage spec={scene} />
        ) : scene.kind === 'workflow' ? (
          <WorkflowIllustrationScene />
        ) : (
          <Floating3DCardsStage
            headline={
              scene.kind === 'hero'
                ? '7 Integrated Modules · Role-Based · Audit-Ready'
                : 'Ready to Standardize Your Maintenance Operations?'
            }
            subcopy={
              scene.kind === 'hero'
                ? 'Auth & RBAC · Dashboard · Work Orders · My Work · Assets · Reports · Administration'
                : 'Visit solutekno.my.id to schedule a 15-minute live walkthrough with the PT Prima Teknik demo.'
            }
          />
        )}

        <ProgressFooter
          currentChapter={scene.chapter}
          totalFrames={totalFrames}
          globalFrame={globalFrame}
        />
      </AbsoluteFill>
    </SceneTransitionWrapper>
  );
}

function CompositionRunner({ scenes }: { scenes: DemoScene[] }) {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  let offset = 0;
  return (
    <AbsoluteFill>
      <AnimatedBackground />
      {scenes.map((scene, idx) => {
        const from = offset;
        offset += scene.durationFrames;
        return (
          <Sequence
            key={`${scene.chapter}-${idx}`}
            from={from}
            durationInFrames={scene.durationFrames}
          >
            <SceneRenderer
              scene={scene}
              totalFrames={durationInFrames}
              globalFrame={globalFrame}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}

export function SsmProductDemo() {
  return <CompositionRunner scenes={MAIN_SCENES} />;
}

export function SsmShortDemo() {
  const shortScenes: DemoScene[] = [
    { ...MAIN_SCENES[0], durationFrames: 150 },
    { ...MAIN_SCENES[2], durationFrames: 240 },
    { ...MAIN_SCENES[3], durationFrames: 270 },
    { ...MAIN_SCENES[4], durationFrames: 270 },
    { ...MAIN_SCENES[7], durationFrames: 240 },
    { ...MAIN_SCENES[9], durationFrames: 180 },
  ];
  return <CompositionRunner scenes={shortScenes} />;
}
