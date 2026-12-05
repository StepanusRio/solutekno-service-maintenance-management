import type { ReactNode } from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export interface CalloutSpec {
  label: string;
  detail: string;
  /** Percentage coordinates (0-100) over the screenshot */
  xPct: number;
  yPct: number;
  /** Camera target zoom and pan during focus phase */
  zoom?: number;
  panXPct?: number;
  panYPct?: number;
}

export function AnimatedBackground() {
  const frame = useCurrentFrame();
  const driftX = interpolate(frame, [0, 600], [-40, 40], {
    extrapolateRight: 'extend',
  });
  const driftY = interpolate(frame, [0, 600], [20, -20], {
    extrapolateRight: 'extend',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B1220', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: -120,
          background:
            'radial-gradient(circle at 22% 25%, rgba(15,76,129,0.42), transparent 52%), radial-gradient(circle at 80% 75%, rgba(5,150,105,0.22), transparent 48%)',
          transform: `translate(${driftX}px, ${driftY}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    </AbsoluteFill>
  );
}

export function KineticHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badgeSpring = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 140 },
  });
  const titleSpring = spring({
    fps,
    frame: Math.max(0, frame - 5),
    config: { damping: 16, stiffness: 130 },
  });
  const subSpring = spring({
    fps,
    frame: Math.max(0, frame - 11),
    config: { damping: 18, stiffness: 120 },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          opacity: badgeSpring,
          transform: `translateY(${interpolate(badgeSpring, [0, 1], [16, 0])}px)`,
          alignSelf: 'flex-start',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'rgba(15, 76, 129, 0.9)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            color: '#E0F2FE',
            padding: '6px 14px',
            borderRadius: 999,
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: '0.02em',
          }}
        >
          {badge}
        </span>
      </div>

      <h1
        style={{
          fontSize: 44,
          fontWeight: 700,
          margin: 0,
          color: '#F8FAFC',
          letterSpacing: '-0.02em',
          opacity: titleSpring,
          transform: `translateY(${interpolate(titleSpring, [0, 1], [20, 0])}px)`,
        }}
      >
        {title}
      </h1>

      <p
        style={{
          fontSize: 22,
          color: '#CBD5E1',
          margin: 0,
          maxWidth: 1240,
          lineHeight: 1.35,
          opacity: subSpring,
          transform: `translateY(${interpolate(subSpring, [0, 1], [16, 0])}px)`,
        }}
      >
        {subtitle}
      </p>
    </div>
  );
}

export function InteractiveScreenStage({
  screenshot,
  callout,
  durationFrames,
}: {
  screenshot: string;
  callout?: CalloutSpec;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({
    fps,
    frame: Math.max(0, frame - 6),
    config: { damping: 18, stiffness: 100 },
  });

  const rotateX = interpolate(enterSpring, [0, 1], [7, 0]);
  const enterScale = interpolate(enterSpring, [0, 1], [0.94, 1]);
  const enterY = interpolate(enterSpring, [0, 1], [36, 0]);

  // Smooth camera focus zoom-in during middle of scene, then ease back
  const focusStart = Math.round(durationFrames * 0.25);
  const focusPeak = Math.round(durationFrames * 0.45);
  const focusEnd = Math.round(durationFrames * 0.85);
  const targetZoom = callout?.zoom ?? 1.05;
  const targetPanX = callout?.panXPct ?? 0;
  const targetPanY = callout?.panYPct ?? 0;

  const camZoom =
    durationFrames > 60
      ? interpolate(
          frame,
          [0, focusStart, focusPeak, focusEnd, durationFrames],
          [1, 1, targetZoom, targetZoom, 1.01],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 1;

  const camX =
    durationFrames > 60
      ? interpolate(
          frame,
          [0, focusStart, focusPeak, focusEnd, durationFrames],
          [0, 0, targetPanX, targetPanX, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 0;

  const camY =
    durationFrames > 60
      ? interpolate(
          frame,
          [0, focusStart, focusPeak, focusEnd, durationFrames],
          [0, 0, targetPanY, targetPanY, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 0;

  const calloutSpring = spring({
    fps,
    frame: Math.max(0, frame - focusStart),
    config: { damping: 14, stiffness: 130 },
  });

  const pulse = 1 + Math.sin(frame * 0.2) * 0.14;

  return (
    <div
      style={{
        flex: 1,
        marginTop: 22,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid rgba(148, 163, 184, 0.28)',
        boxShadow: '0 28px 70px rgba(0, 0, 0, 0.55)',
        backgroundColor: '#0F172A',
        transform: `perspective(1400px) translateY(${enterY}px) rotateX(${rotateX}deg) scale(${enterScale})`,
        opacity: enterSpring,
      }}
    >
      {/* Crisp Browser Chrome Bar */}
      <div
        style={{
          height: 36,
          backgroundColor: '#1E293B',
          borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: '#EF4444',
            }}
          />
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: '#F59E0B',
            }}
          />
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: '#10B981',
            }}
          />
        </div>
        <div
          style={{
            backgroundColor: '#0F172A',
            color: '#94A3B8',
            fontSize: 13,
            padding: '3px 16px',
            borderRadius: 6,
            fontFamily: 'ui-monospace, monospace',
          }}
        >
          PT Prima Teknik · Operations Portal
        </div>
        <div style={{ width: 46 }} />
      </div>

      {/* Screenshot Viewport with Camera Motion + Spotlight Callout */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${camZoom}) translate(${camX}%, ${camY}%)`,
            transformOrigin: 'center center',
            position: 'relative',
          }}
        >
          <Img
            src={staticFile(screenshot)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />

          {callout ? (
            <div
              style={{
                position: 'absolute',
                left: `${callout.xPct}%`,
                top: `${callout.yPct}%`,
                transform: 'translate(-50%, -50%)',
                opacity: calloutSpring,
                pointerEvents: 'none',
              }}
            >
              {/* Pulsing target ring */}
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '3px solid #059669',
                  backgroundColor: 'rgba(5, 150, 105, 0.18)',
                  transform: `scale(${pulse})`,
                  boxShadow: '0 0 24px rgba(5, 150, 105, 0.55)',
                }}
              />
              {/* Floating annotation card */}
              <div
                style={{
                  position: 'absolute',
                  top: 42,
                  left: callout.xPct > 65 ? -250 : 12,
                  width: 280,
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
                  transform: `scale(${interpolate(calloutSpring, [0, 1], [0.85, 1])})`,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 15,
                    fontWeight: 700,
                    color: '#38BDF8',
                  }}
                >
                  {callout.label}
                </p>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: 13,
                    lineHeight: 1.35,
                    color: '#E2E8F0',
                  }}
                >
                  {callout.detail}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const WORKFLOW_NODES = [
  {
    step: '01 · Requester',
    status: 'OPEN',
    color: '#0F4C81',
    desc: 'Submits fault linked to asset AST-HVAC-001',
  },
  {
    step: '02 · Service Manager',
    status: 'ASSIGNED',
    color: '#4F46E5',
    desc: 'Reviews priority & dispatches HVAC technician',
  },
  {
    step: '03 · Technician',
    status: 'IN_PROGRESS -> RESOLVED',
    color: '#D97706',
    desc: 'Logs field notes & verified resolution summary',
  },
  {
    step: '04 · Verification',
    status: 'CLOSED',
    color: '#059669',
    desc: 'Manager closes ticket; KPIs update live',
  },
];

export function WorkflowIllustrationScene() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lineProgress = interpolate(frame, [15, 120], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        flex: 1,
        marginTop: 26,
        borderRadius: 16,
        border: '1px solid rgba(148, 163, 184, 0.25)',
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        padding: 40,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: '#FCD34D',
            backgroundColor: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            padding: '5px 12px',
            borderRadius: 6,
          }}
        >
          CONCEPTUAL WORKFLOW ILLUSTRATION
        </span>
      </div>

      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 24,
          alignItems: 'center',
        }}
      >
        {/* Animated connector bar behind cards */}
        <div
          style={{
            position: 'absolute',
            left: '10%',
            right: '10%',
            top: '50%',
            height: 4,
            backgroundColor: 'rgba(148, 163, 184, 0.2)',
            zIndex: 0,
          }}
        >
          <div
            style={{
              width: `${lineProgress * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #0F4C81, #4F46E5, #059669)',
            }}
          />
        </div>

        {WORKFLOW_NODES.map((node, idx) => {
          const cardSpring = spring({
            fps,
            frame: Math.max(0, frame - idx * 18),
            config: { damping: 14, stiffness: 120 },
          });
          return (
            <div
              key={node.step}
              style={{
                position: 'relative',
                zIndex: 1,
                backgroundColor: '#1E293B',
                border: `2px solid ${node.color}`,
                borderRadius: 14,
                padding: 24,
                opacity: cardSpring,
                transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.92, 1])})`,
                boxShadow: '0 18px 40px rgba(0,0,0,0.4)',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: node.color,
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                {node.status}
              </span>
              <h3
                style={{
                  margin: '14px 0 8px',
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {node.step}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 16,
                  lineHeight: 1.4,
                  color: '#CBD5E1',
                }}
              >
                {node.desc}
              </p>
            </div>
          );
        })}
      </div>

      <p
        style={{
          margin: 0,
          textAlign: 'center',
          fontSize: 16,
          color: '#94A3B8',
        }}
      >
        Every transition is role-authorized via RBAC and recorded in an
        immutable chronological activity timeline.
      </p>
    </div>
  );
}

export function SceneTransitionWrapper({
  durationFrames,
  children,
}: {
  durationFrames: number;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationFrames - 10), durationFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {children}
    </AbsoluteFill>
  );
}

export function ProgressFooter({
  currentChapter,
  totalFrames,
  globalFrame,
}: {
  currentChapter: string;
  totalFrames: number;
  globalFrame: number;
}) {
  const pct = Math.min(100, Math.max(0, (globalFrame / totalFrames) * 100));

  return (
    <div
      style={{
        marginTop: 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 14,
          color: '#94A3B8',
        }}
      >
        <span>{currentChapter}</span>
        <span>PT Prima Teknik · Simulated Demo Dataset</span>
      </div>
      <div
        style={{
          height: 4,
          width: '100%',
          backgroundColor: 'rgba(148, 163, 184, 0.2)',
          borderRadius: 999,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #38BDF8, #059669)',
          }}
        />
      </div>
    </div>
  );
}
