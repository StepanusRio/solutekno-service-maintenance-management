import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  AnimatedBackground,
  InteractiveScreenStage,
  KineticHeader,
  ProgressFooter,
  SceneTransitionWrapper,
  WorkflowIllustrationScene,
  type CalloutSpec,
} from './components/MotionPrimitives';

interface SceneConfig {
  badge: string;
  title: string;
  subtitle: string;
  chapter: string;
  durationFrames: number;
  kind: 'hero' | 'workflow' | 'screen' | 'outro';
  screenshot?: string;
  callout?: CalloutSpec;
}

const MAIN_SCENES: SceneConfig[] = [
  {
    kind: 'hero',
    badge: 'Solutekno · Business Software Specialist',
    title: 'Service & Maintenance Management (SSM)',
    subtitle:
      'Replace scattered maintenance requests with accountable work orders, asset health tracking, and live operational visibility.',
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
    kind: 'screen',
    badge: 'Operations Portal',
    title: 'Role-Based Entry for Facility Teams',
    subtitle:
      'Dedicated portal for Requesters, Service Managers, Technicians, and Administrators.',
    chapter: '03 / Authentication & RBAC',
    screenshot: 'screenshots/01-login-portal.png',
    callout: {
      label: 'Production Sign-In Portal',
      detail: 'Secure cookie-based JWT auth with strict role scoping.',
      xPct: 68,
      yPct: 52,
      zoom: 1.06,
      panXPct: -4,
      panYPct: 0,
    },
    durationFrames: 420,
  },
  {
    kind: 'screen',
    badge: 'Manager Visibility',
    title: 'Live Operational Dashboard',
    subtitle:
      'Monitor cohort totals, status distribution, created vs resolved trends, and response times.',
    chapter: '04 / Dashboard KPIs & Charts',
    screenshot: 'screenshots/02-dashboard-overview.png',
    callout: {
      label: 'Interactive Status & Trends',
      detail: 'Click any status slice or bar to drill down into matching work orders.',
      xPct: 38,
      yPct: 74,
      zoom: 1.08,
      panXPct: 3,
      panYPct: -5,
    },
    durationFrames: 570,
  },
  {
    kind: 'screen',
    badge: 'Backlog & Asset Health',
    title: 'Aging Backlog & Equipment Readiness',
    subtitle:
      'Spot overdue tickets by aging bucket (0-1d to >14d) and track asset condition.',
    chapter: '05 / Backlog & Asset Health',
    screenshot: 'screenshots/03-dashboard-backlog-assets.png',
    callout: {
      label: 'Aging Bucket Monitor',
      detail: 'Highlights active backlog age before SLA breaches escalate.',
      xPct: 52,
      yPct: 34,
      zoom: 1.07,
      panXPct: 0,
      panYPct: 4,
    },
    durationFrames: 540,
  },
  {
    kind: 'screen',
    badge: 'Dispatch & Triage',
    title: 'Filterable Work Order Queue',
    subtitle:
      'Filter tickets by status, priority, category, and overdue SLA flags in real time.',
    chapter: '06 / Work Order Queue',
    screenshot: 'screenshots/04-work-orders-list.png',
    callout: {
      label: 'Multi-Facet Filter Bar',
      detail: 'Synced directly with Dashboard chart drill-downs.',
      xPct: 45,
      yPct: 28,
      zoom: 1.06,
      panXPct: 0,
      panYPct: 5,
    },
    durationFrames: 480,
  },
  {
    kind: 'screen',
    badge: 'Full Audit Trail',
    title: 'Work Order Lifecycle & Timeline',
    subtitle:
      'Every assignment, status transition, and technician note is logged chronologically.',
    chapter: '07 / Audit Timeline',
    screenshot: 'screenshots/05-work-order-detail.png',
    callout: {
      label: 'Immutable Activity Log',
      detail: 'Tracks CREATED, ASSIGNED, IN_PROGRESS, and field notes with timestamps.',
      xPct: 38,
      yPct: 70,
      zoom: 1.08,
      panXPct: 4,
      panYPct: -5,
    },
    durationFrames: 570,
  },
  {
    kind: 'screen',
    badge: 'Technician Execution',
    title: 'Focused My Work Queue',
    subtitle:
      'Technicians view assigned jobs, log field updates, and submit verified resolutions.',
    chapter: '08 / Technician My Work',
    screenshot: 'screenshots/08-my-work-technician.png',
    callout: {
      label: 'Technician-Scoped Queue',
      detail: 'Shows only active tasks assigned to the signed-in technician.',
      xPct: 48,
      yPct: 44,
      zoom: 1.06,
      panXPct: 0,
      panYPct: 2,
    },
    durationFrames: 480,
  },
  {
    kind: 'screen',
    badge: 'Analytics & CSV Export',
    title: 'Team & Technician Workload Attribution',
    subtitle:
      'Compare active, overdue, and resolved counts with accurate RESOLVED-time snapshots.',
    chapter: '09 / Performance & Export',
    screenshot: 'screenshots/07-reports-analytics.png',
    callout: {
      label: 'Snapshot Attribution',
      detail: 'Historical resolved counts stay accurate even if technicians change teams.',
      xPct: 35,
      yPct: 68,
      zoom: 1.08,
      panXPct: 4,
      panYPct: -4,
    },
    durationFrames: 540,
  },
  {
    kind: 'outro',
    badge: 'Solutekno · PT Prima Teknik Demo',
    title: 'Schedule a Live Walkthrough',
    subtitle:
      'Simulated dataset: PT Prima Teknik. Contact Solutekno for tailored discovery & deployment.',
    chapter: '10 / Next Steps',
    durationFrames: 330,
  },
];

function BrandStage({ kind }: { kind: 'hero' | 'outro' }) {
  return (
    <div
      style={{
        flex: 1,
        marginTop: 26,
        borderRadius: 16,
        border: '1px solid rgba(56, 189, 248, 0.25)',
        background:
          'linear-gradient(135deg, rgba(15, 76, 129, 0.45) 0%, rgba(15, 23, 42, 0.92) 70%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: 48,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontSize: 36,
          fontWeight: 700,
          color: '#F8FAFC',
        }}
      >
        {kind === 'hero'
          ? 'Structured Work Orders · Asset Health · Live SLA Visibility'
          : 'Ready to Standardize Your Maintenance Operations?'}
      </div>
      <div style={{ fontSize: 20, color: '#94A3B8', maxWidth: 820 }}>
        {kind === 'hero'
          ? 'Built for facility teams managing HVAC, electrical, IT, and building equipment.'
          : 'Visit solutekno.my.id to schedule a 15-minute live walkthrough with the PT Prima Teknik demo.'}
      </div>
    </div>
  );
}

function SceneRenderer({
  scene,
  totalFrames,
  globalFrame,
}: {
  scene: SceneConfig;
  totalFrames: number;
  globalFrame: number;
}) {
  return (
    <SceneTransitionWrapper durationFrames={scene.durationFrames}>
      <AbsoluteFill
        style={{
          padding: '44px 56px 32px',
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

        {scene.kind === 'screen' && scene.screenshot ? (
          <InteractiveScreenStage
            screenshot={scene.screenshot}
            callout={scene.callout}
            durationFrames={scene.durationFrames}
          />
        ) : scene.kind === 'workflow' ? (
          <WorkflowIllustrationScene />
        ) : (
          <BrandStage kind={scene.kind === 'outro' ? 'outro' : 'hero'} />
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

function CompositionRunner({ scenes }: { scenes: SceneConfig[] }) {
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
  const shortScenes: SceneConfig[] = [
    { ...MAIN_SCENES[0], durationFrames: 150 },
    { ...MAIN_SCENES[1], durationFrames: 240 },
    { ...MAIN_SCENES[3], durationFrames: 270 },
    { ...MAIN_SCENES[6], durationFrames: 270 },
    { ...MAIN_SCENES[8], durationFrames: 240 },
    { ...MAIN_SCENES[9], durationFrames: 180 },
  ];
  return <CompositionRunner scenes={shortScenes} />;
}
