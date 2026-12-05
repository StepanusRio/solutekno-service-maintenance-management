import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

interface SceneConfig {
  title: string;
  subtitle: string;
  screenshot?: string;
  badge: string;
  durationFrames: number;
}

const MAIN_SCENES: SceneConfig[] = [
  {
    badge: 'Solutekno · Business Software Specialist',
    title: 'Service & Maintenance Management (SSM)',
    subtitle:
      'Structured work orders, asset health tracking, and accountable maintenance workflows.',
    durationFrames: 300,
  },
  {
    badge: '01 · Operations Portal',
    title: 'Role-Based Entry for Facility Teams',
    subtitle:
      'Dedicated portal for Requesters, Service Managers, Technicians, and Administrators.',
    screenshot: 'screenshots/01-login-portal.png',
    durationFrames: 450,
  },
  {
    badge: '02 · Manager Visibility',
    title: 'Live Operational Dashboard',
    subtitle:
      'Monitor cohort totals, status distribution, created vs resolved trends, and response times.',
    screenshot: 'screenshots/02-dashboard-overview.png',
    durationFrames: 600,
  },
  {
    badge: '03 · Backlog & Asset Health',
    title: 'Aging Backlog & Equipment Readiness',
    subtitle:
      'Track aging buckets (0-1d to >14d) and asset condition across facility locations.',
    screenshot: 'screenshots/03-dashboard-backlog-assets.png',
    durationFrames: 600,
  },
  {
    badge: '04 · Dispatch & Triage',
    title: 'Filterable Work Order Queue',
    subtitle:
      'Filter by status, priority, category, and overdue SLA flags in real time.',
    screenshot: 'screenshots/04-work-orders-list.png',
    durationFrames: 540,
  },
  {
    badge: '05 · Full Audit Trail',
    title: 'Work Order Lifecycle & Timeline',
    subtitle:
      'Every assignment, status transition, and technician note is recorded chronologically.',
    screenshot: 'screenshots/05-work-order-detail.png',
    durationFrames: 600,
  },
  {
    badge: '06 · Technician Execution',
    title: 'Focused My Work Queue',
    subtitle:
      'Technicians view assigned tickets, log field findings, and submit verified resolutions.',
    screenshot: 'screenshots/08-my-work-technician.png',
    durationFrames: 540,
  },
  {
    badge: '07 · Analytics & CSV Export',
    title: 'Team & Technician Workload Attribution',
    subtitle:
      'Compare active, overdue, and resolved counts with accurate RESOLVED-time snapshots.',
    screenshot: 'screenshots/07-reports-analytics.png',
    durationFrames: 540,
  },
  {
    badge: 'Solutekno · PT Prima Teknik Demo',
    title: 'Schedule a Live Walkthrough',
    subtitle:
      'Simulated dataset: PT Prima Teknik. Contact Solutekno for tailored deployment & discovery.',
    durationFrames: 330,
  },
];

function Slide({ scene }: { scene: SceneConfig }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const scale = interpolate(frame, [0, scene.durationFrames], [1, 1.02], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: 56,
        opacity,
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span
          style={{
            alignSelf: 'flex-start',
            backgroundColor: '#0F4C81',
            color: '#FFFFFF',
            padding: '6px 14px',
            borderRadius: 999,
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          {scene.badge}
        </span>
        <h1 style={{ fontSize: 48, fontWeight: 700, margin: 0 }}>
          {scene.title}
        </h1>
        <p style={{ fontSize: 24, color: '#CBD5E1', margin: 0, maxWidth: 1200 }}>
          {scene.subtitle}
        </p>
      </div>

      {scene.screenshot ? (
        <div
          style={{
            flex: 1,
            marginTop: 28,
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid #334155',
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            transform: `scale(${scale})`,
            backgroundColor: '#FFFFFF',
          }}
        >
          <Img
            src={staticFile(scene.screenshot)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            border: '1px solid #334155',
            background: 'linear-gradient(135deg, #0F4C81 0%, #0F172A 75%)',
            marginTop: 28,
            fontSize: 32,
            fontWeight: 600,
            color: '#E2E8F0',
          }}
        >
          Solutekno Service &amp; Maintenance Management
        </div>
      )}
    </AbsoluteFill>
  );
}

export function SsmProductDemo() {
  let offset = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A' }}>
      {MAIN_SCENES.map((scene, idx) => {
        const from = offset;
        offset += scene.durationFrames;
        return (
          <Sequence
            key={`main-${idx}`}
            from={from}
            durationInFrames={scene.durationFrames}
          >
            <Slide scene={scene} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}

export function SsmShortDemo() {
  const shortScenes = [
    { ...MAIN_SCENES[0], durationFrames: 180 },
    { ...MAIN_SCENES[2], durationFrames: 300 },
    { ...MAIN_SCENES[5], durationFrames: 300 },
    { ...MAIN_SCENES[6], durationFrames: 270 },
    { ...MAIN_SCENES[8], durationFrames: 300 },
  ];
  let offset = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A' }}>
      {shortScenes.map((scene, idx) => {
        const from = offset;
        offset += scene.durationFrames;
        return (
          <Sequence
            key={`short-${idx}`}
            from={from}
            durationInFrames={scene.durationFrames}
          >
            <Slide scene={scene} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
