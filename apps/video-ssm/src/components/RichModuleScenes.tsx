import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { type CalloutSpec } from './MotionPrimitives';

export interface ModuleFeatureItem {
  title: string;
  detail: string;
  tag: string;
}

export type ModuleVisualKind =
  | 'auth-rbac'
  | 'dashboard-kpi'
  | 'wo-lifecycle'
  | 'my-work'
  | 'assets-health'
  | 'reports-snapshot'
  | 'admin-master';

export interface RichModuleSpec {
  moduleCode: string;
  badge: string;
  title: string;
  subtitle: string;
  chapter: string;
  durationFrames: number;
  visualKind: ModuleVisualKind;
  screenshot?: string;
  callout?: CalloutSpec;
  features: ModuleFeatureItem[];
}

function AnimatedRbacWidget() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const roles = [
    { name: 'REQUESTER', scope: 'Create & track own WOs', color: '#0F4C81' },
    { name: 'TECHNICIAN', scope: 'Execute My Work & resolve', color: '#D97706' },
    { name: 'SERVICE_MANAGER', scope: 'Dispatch, close & KPIs', color: '#4F46E5' },
    { name: 'ADMIN', scope: 'Users, Teams & Categories', color: '#059669' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {roles.map((r, i) => {
        const s = spring({
          fps,
          frame: Math.max(0, frame - (14 + i * 10)),
          config: { damping: 14, stiffness: 140 },
        });
        return (
          <div
            key={r.name}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: 10,
              backgroundColor: 'rgba(30, 41, 59, 0.9)',
              border: `1px solid ${r.color}`,
              opacity: s,
              transform: `translateX(${interpolate(s, [0, 1], [-24, 0])}px)`,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundColor: r.color,
                padding: '3px 10px',
                borderRadius: 999,
              }}
            >
              {r.name}
            </span>
            <span style={{ fontSize: 14, color: '#CBD5E1' }}>{r.scope}</span>
          </div>
        );
      })}
    </div>
  );
}

function AnimatedDashboardWidget() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bars = [
    { label: 'OPEN', pct: 24, color: '#0F4C81' },
    { label: 'IN_PROGRESS', pct: 24, color: '#D97706' },
    { label: 'RESOLVED', pct: 32, color: '#059669' },
    { label: 'CLOSED', pct: 20, color: '#64748B' },
  ];

  return (
    <div
      style={{
        padding: 16,
        borderRadius: 12,
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          fontWeight: 700,
          color: '#38BDF8',
          textTransform: 'uppercase',
        }}
      >
        <span>Live Status &amp; Aging Engine</span>
        <span>Asia/Jakarta</span>
      </div>
      {bars.map((b, i) => {
        const s = spring({
          fps,
          frame: Math.max(0, frame - (16 + i * 8)),
          config: { damping: 14, stiffness: 120 },
        });
        return (
          <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#E2E8F0' }}>
              <span>{b.label}</span>
              <span>{Math.round(b.pct * s)}%</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, backgroundColor: '#0F172A', overflow: 'hidden' }}>
              <div style={{ width: `${b.pct * 2.5 * s}%`, height: '100%', backgroundColor: b.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AnimatedStateMachineWidget() {
  const frame = useCurrentFrame();
  const states = [
    { label: 'OPEN', color: '#0F4C81' },
    { label: 'ASSIGNED', color: '#4F46E5' },
    { label: 'IN_PROGRESS', color: '#D97706' },
    { label: 'RESOLVED', color: '#059669' },
    { label: 'CLOSED', color: '#475569' },
  ];
  const activeIdx = Math.min(states.length - 1, Math.floor(frame / 45) % states.length);

  return (
    <div
      style={{
        padding: 16,
        borderRadius: 12,
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>
        Enforced State Machine + Audit Trail
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {states.map((st, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div key={st.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '5px 10px',
                  borderRadius: 999,
                  backgroundColor: isActive ? st.color : '#0F172A',
                  border: `1.5px solid ${st.color}`,
                  color: '#F8FAFC',
                  transform: `scale(${isActive ? 1.08 : 1})`,
                  boxShadow: isActive ? `0 0 16px ${st.color}` : 'none',
                }}
              >
                {st.label}
              </span>
              {idx < states.length - 1 ? (
                <span style={{ color: '#64748B', fontSize: 14 }}>→</span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AnimatedModuleWidget({ kind }: { kind: ModuleVisualKind }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (kind === 'auth-rbac') return <AnimatedRbacWidget />;
  if (kind === 'dashboard-kpi') return <AnimatedDashboardWidget />;
  if (kind === 'wo-lifecycle') return <AnimatedStateMachineWidget />;

  const genericBadges: Record<
    Exclude<ModuleVisualKind, 'auth-rbac' | 'dashboard-kpi' | 'wo-lifecycle'>,
    { header: string; pills: { label: string; color: string }[] }
  > = {
    'my-work': {
      header: 'Technician Field Execution',
      pills: [
        { label: 'Assigned Queue Only', color: '#0F4C81' },
        { label: 'Activity Notes', color: '#D97706' },
        { label: 'Mandatory Resolution Summary', color: '#059669' },
      ],
    },
    'assets-health': {
      header: 'Equipment Readiness States',
      pills: [
        { label: 'OPERATIONAL', color: '#059669' },
        { label: 'NEEDS_MAINTENANCE', color: '#D97706' },
        { label: 'OUT_OF_SERVICE', color: '#DC2626' },
      ],
    },
    'reports-snapshot': {
      header: 'M7.4 Attribution & Export',
      pills: [
        { label: 'RESOLVED-Time Snapshot', color: '#0F4C81' },
        { label: 'Team & Tech Comparison', color: '#4F46E5' },
        { label: 'Filtered CSV Export', color: '#059669' },
      ],
    },
    'admin-master': {
      header: 'Admin-Only Master Data',
      pills: [
        { label: 'Users & Role Assignment', color: '#0F4C81' },
        { label: 'Maintenance Teams', color: '#4F46E5' },
        { label: 'Problem Categories', color: '#059669' },
      ],
    },
  };

  const cfg = genericBadges[kind];
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 12,
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>
        {cfg.header}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {cfg.pills.map((p, idx) => {
          const s = spring({
            fps,
            frame: Math.max(0, frame - (16 + idx * 10)),
            config: { damping: 14, stiffness: 130 },
          });
          return (
            <span
              key={p.label}
              style={{
                fontSize: 13,
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 8,
                backgroundColor: p.color,
                color: '#FFFFFF',
                opacity: s,
                transform: `scale(${interpolate(s, [0, 1], [0.85, 1])})`,
              }}
            >
              {p.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function RichModuleSplitStage({
  spec,
}: {
  spec: RichModuleSpec;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const panelSpring = spring({
    fps,
    frame: Math.max(0, frame - 4),
    config: { damping: 15, stiffness: 120 },
  });

  const floatY = Math.sin(frame * 0.04) * 5;
  const zoomStart = Math.round(spec.durationFrames * 0.35);
  const zoomSpring = spring({
    fps,
    frame: Math.max(0, frame - zoomStart),
    config: { damping: 16, stiffness: 110 },
  });
  const imgScale = 1 + 0.07 * zoomSpring;

  return (
    <div
      style={{
        flex: 1,
        marginTop: 18,
        display: 'grid',
        gridTemplateColumns: spec.screenshot ? '0.92fr 1.25fr' : '1fr',
        gap: 28,
        alignItems: 'stretch',
      }}
    >
      {/* Left: Rich Motion Feature Breakdown + Conceptual Motion Graphic */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 14,
          backgroundColor: 'rgba(15, 23, 42, 0.84)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          borderRadius: 16,
          padding: 24,
          opacity: panelSpring,
          transform: `translateX(${interpolate(panelSpring, [0, 1], [-28, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#38BDF8',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            {spec.moduleCode}
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#FCD34D',
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              padding: '3px 8px',
              borderRadius: 6,
            }}
          >
            CONCEPTUAL MOTION GRAPHIC
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {spec.features.map((feat, idx) => {
            const itemSpring = spring({
              fps,
              frame: Math.max(0, frame - (10 + idx * 12)),
              config: { damping: 14, stiffness: 135 },
            });
            return (
              <div
                key={feat.title}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(30, 41, 59, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  opacity: itemSpring,
                  transform: `translateY(${interpolate(itemSpring, [0, 1], [18, 0])}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC' }}>
                    {feat.title}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#34D399',
                      backgroundColor: 'rgba(5, 150, 105, 0.2)',
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    {feat.tag}
                  </span>
                </div>
                <p style={{ margin: '5px 0 0', fontSize: 14, lineHeight: 1.38, color: '#CBD5E1' }}>
                  {feat.detail}
                </p>
              </div>
            );
          })}
        </div>

        <AnimatedModuleWidget kind={spec.visualKind} />
      </div>

      {/* Right: 3D Floating Real Screenshot Viewport */}
      {spec.screenshot ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 18,
            overflow: 'hidden',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)',
            backgroundColor: '#0F172A',
            opacity: panelSpring,
            transform: `perspective(1400px) translateY(${floatY}px) rotateY(${interpolate(panelSpring, [0, 1], [8, -2])}deg) scale(${interpolate(panelSpring, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              height: 34,
              backgroundColor: '#1E293B',
              borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 14px',
            }}
          >
            <div style={{ display: 'flex', gap: 7 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#EF4444' }} />
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#10B981' }} />
            </div>
            <span style={{ fontSize: 12, color: '#94A3B8', fontFamily: 'ui-monospace, monospace' }}>
              PT Prima Teknik · Actual UI Capture
            </span>
            <div style={{ width: 40 }} />
          </div>

          <div style={{ flex: 1, overflow: 'hidden', backgroundColor: '#FFFFFF', position: 'relative' }}>
            <Img
              src={staticFile(spec.screenshot)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                transform: `scale(${imgScale})`,
                transformOrigin: 'center center',
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
