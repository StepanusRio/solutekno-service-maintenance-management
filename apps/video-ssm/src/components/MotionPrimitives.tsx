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
  actionChip?: string;
  /** Target coordinates (0-100%) where the cursor clicks */
  xPct: number;
  yPct: number;
  /** Optional cursor start coordinates (0-100%) */
  startXPct?: number;
  startYPct?: number;
  /** Camera zoom punch during click focus */
  zoom?: number;
  panXPct?: number;
  panYPct?: number;
}

export function AnimatedBackground() {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 60;
  const driftY = Math.cos(frame * 0.012) * 40;

  return (
    <AbsoluteFill style={{ backgroundColor: '#070D19', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: -160,
          background:
            'radial-gradient(circle at 20% 20%, rgba(15,76,129,0.48), transparent 48%), radial-gradient(circle at 82% 78%, rgba(5,150,105,0.28), transparent 46%), radial-gradient(circle at 55% 45%, rgba(56,189,248,0.12), transparent 55%)',
          transform: `translate(${driftX}px, ${driftY}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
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
    config: { damping: 14, stiffness: 180 },
  });
  const titleSpring = spring({
    fps,
    frame: Math.max(0, frame - 3),
    config: { damping: 14, stiffness: 160 },
  });
  const subSpring = spring({
    fps,
    frame: Math.max(0, frame - 8),
    config: { damping: 16, stiffness: 140 },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          opacity: badgeSpring,
          transform: `translateY(${interpolate(badgeSpring, [0, 1], [14, 0])}px) scale(${interpolate(badgeSpring, [0, 1], [0.92, 1])})`,
          alignSelf: 'flex-start',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'rgba(15, 76, 129, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#E0F2FE',
            padding: '5px 14px',
            borderRadius: 999,
            fontSize: 17,
            fontWeight: 600,
            letterSpacing: '0.02em',
            boxShadow: '0 6px 20px rgba(15, 76, 129, 0.45)',
          }}
        >
          {badge}
        </span>
      </div>

      {/* Masked kinetic title reveal */}
      <div style={{ overflow: 'hidden' }}>
        <h1
          style={{
            fontSize: 44,
            fontWeight: 800,
            margin: 0,
            color: '#F8FAFC',
            letterSpacing: '-0.025em',
            transform: `translateY(${interpolate(titleSpring, [0, 1], [105, 0])}%)`,
            opacity: titleSpring,
          }}
        >
          {title}
        </h1>
      </div>

      <div style={{ overflow: 'hidden' }}>
        <p
          style={{
            fontSize: 21,
            color: '#CBD5E1',
            margin: 0,
            maxWidth: 1240,
            lineHeight: 1.35,
            transform: `translateY(${interpolate(subSpring, [0, 1], [100, 0])}%)`,
            opacity: subSpring,
          }}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function AnimatedCursor({
  callout,
  moveStartFrame,
  clickFrame,
}: {
  callout: CalloutSpec;
  moveStartFrame: number;
  clickFrame: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const moveProgress = spring({
    fps,
    frame: Math.max(0, frame - moveStartFrame),
    config: { damping: 18, stiffness: 95 },
  });

  const startX = callout.startXPct ?? Math.min(88, callout.xPct + 18);
  const startY = callout.startYPct ?? Math.min(88, callout.yPct + 18);
  const curX = interpolate(moveProgress, [0, 1], [startX, callout.xPct]);
  const curY = interpolate(moveProgress, [0, 1], [startY, callout.yPct]);

  // Click press bounce around clickFrame
  const clickDelta = frame - clickFrame;
  const pressScale =
    clickDelta >= 0 && clickDelta <= 10
      ? interpolate(clickDelta, [0, 4, 10], [1, 0.78, 1])
      : 1;

  // Expanding ripple ring on click
  const rippleProgress =
    clickDelta >= 0
      ? interpolate(clickDelta, [0, 26], [0, 1], { extrapolateRight: 'clamp' })
      : 0;
  const rippleOpacity =
    clickDelta >= 0
      ? interpolate(clickDelta, [0, 6, 26], [0, 0.85, 0], {
          extrapolateRight: 'clamp',
        })
      : 0;

  // Floating annotation card pops right on click
  const cardSpring = spring({
    fps,
    frame: Math.max(0, frame - clickFrame),
    config: { damping: 13, stiffness: 150 },
  });

  const cursorVisible = frame >= moveStartFrame ? 1 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${curX}%`,
        top: `${curY}%`,
        zIndex: 20,
        opacity: cursorVisible,
        pointerEvents: 'none',
      }}
    >
      {/* Click Ripple */}
      {clickDelta >= 0 ? (
        <div
          style={{
            position: 'absolute',
            left: -28,
            top: -28,
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: '3px solid #38BDF8',
            backgroundColor: 'rgba(56, 189, 248, 0.2)',
            transform: `scale(${0.35 + rippleProgress * 1.4})`,
            opacity: rippleOpacity,
          }}
        />
      ) : null}

      {/* Crisp SVG Pointer Arrow */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 28 28"
        style={{
          transform: `scale(${pressScale})`,
          transformOrigin: 'top left',
          filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.55))',
        }}
      >
        <path
          d="M4 3L23 13.5L14.5 16L11 24.5L4 3Z"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>

      {/* Action Chip + Floating Glass Callout Card */}
      <div
        style={{
          position: 'absolute',
          top: 26,
          left: callout.xPct > 62 ? -270 : 18,
          width: 295,
          backgroundColor: 'rgba(9, 14, 28, 0.94)',
          border: '1px solid rgba(56, 189, 248, 0.5)',
          borderRadius: 12,
          padding: '11px 14px',
          boxShadow: '0 18px 40px rgba(0,0,0,0.55)',
          opacity: cardSpring,
          transform: `translateY(${interpolate(cardSpring, [0, 1], [10, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.88, 1])})`,
        }}
      >
        {callout.actionChip ? (
          <span
            style={{
              display: 'inline-block',
              marginBottom: 6,
              backgroundColor: 'rgba(5, 150, 105, 0.22)',
              border: '1px solid rgba(16, 185, 129, 0.5)',
              color: '#34D399',
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 999,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {callout.actionChip}
          </span>
        ) : null}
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
    frame: Math.max(0, frame - 4),
    config: { damping: 15, stiffness: 125 },
  });

  // Dynamic 3D perspective float + snap
  const floatTiltY = Math.sin(frame * 0.035) * 1.4;
  const floatTiltX = Math.cos(frame * 0.03) * 0.9;
  const rotateX = interpolate(enterSpring, [0, 1], [12, 1.5]) + floatTiltX;
  const rotateY = interpolate(enterSpring, [0, 1], [-8, -1.2]) + floatTiltY;
  const enterScale = interpolate(enterSpring, [0, 1], [0.9, 1]);
  const enterY = interpolate(enterSpring, [0, 1], [48, 0]);

  const moveStartFrame = Math.round(durationFrames * 0.14);
  const clickFrame = Math.round(durationFrames * 0.34);
  const zoomEndFrame = Math.round(durationFrames * 0.86);

  // Beat-synced zoom punch triggered right on cursor click
  const zoomSpring = spring({
    fps,
    frame: Math.max(0, frame - clickFrame),
    config: { damping: 16, stiffness: 110 },
  });
  const easeBack =
    frame > zoomEndFrame
      ? interpolate(frame, [zoomEndFrame, durationFrames], [1, 0.25], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  const targetZoom = callout?.zoom ?? 1.1;
  const camZoom = 1 + (targetZoom - 1) * zoomSpring * easeBack;
  const camX = (callout?.panXPct ?? 0) * zoomSpring * easeBack;
  const camY = (callout?.panYPct ?? 0) * zoomSpring * easeBack;

  return (
    <div
      style={{
        flex: 1,
        marginTop: 20,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 18,
        overflow: 'hidden',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        boxShadow:
          '0 32px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255,255,255,0.06)',
        backgroundColor: '#0F172A',
        transform: `perspective(1500px) translateY(${enterY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${enterScale})`,
        opacity: enterSpring,
      }}
    >
      {/* Crisp Browser Chrome */}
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
            padding: '3px 18px',
            borderRadius: 6,
            fontFamily: 'ui-monospace, monospace',
          }}
        >
          PT Prima Teknik · Operations Portal
        </div>
        <div style={{ width: 46 }} />
      </div>

      {/* Viewport with Zoom Punch + Animated Cursor */}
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
            <AnimatedCursor
              callout={callout}
              moveStartFrame={moveStartFrame}
              clickFrame={clickFrame}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Floating3DCardsStage({
  headline,
  subcopy,
}: {
  headline: string;
  subcopy: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cards = [
    {
      src: 'screenshots/05-work-order-detail.png',
      rotateY: 16,
      x: -360,
      y: 26,
      z: -80,
      delay: 6,
    },
    {
      src: 'screenshots/07-reports-analytics.png',
      rotateY: -16,
      x: 360,
      y: 26,
      z: -80,
      delay: 10,
    },
    {
      src: 'screenshots/02-dashboard-overview.png',
      rotateY: 0,
      x: 0,
      y: -10,
      z: 40,
      delay: 2,
    },
  ];

  const floatY = Math.sin(frame * 0.05) * 8;

  return (
    <div
      style={{
        flex: 1,
        marginTop: 22,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: 18,
        border: '1px solid rgba(56, 189, 248, 0.25)',
        background:
          'linear-gradient(145deg, rgba(15, 76, 129, 0.36) 0%, rgba(11, 18, 32, 0.94) 75%)',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 760,
          height: 430,
          transform: `translateY(${floatY}px)`,
        }}
      >
        {cards.map((card) => {
          const s = spring({
            fps,
            frame: Math.max(0, frame - card.delay),
            config: { damping: 14, stiffness: 115 },
          });
          return (
            <div
              key={card.src}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                boxShadow: '0 26px 65px rgba(0, 0, 0, 0.65)',
                backgroundColor: '#FFFFFF',
                opacity: s,
                transform: `perspective(1500px) translateX(${interpolate(s, [0, 1], [0, card.x])}px) translateY(${interpolate(s, [0, 1], [60, card.y])}px) translateZ(${card.z}px) rotateY(${card.rotateY}deg) scale(${interpolate(s, [0, 1], [0.82, 0.88])})`,
              }}
            >
              <Img
                src={staticFile(card.src)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 18,
          textAlign: 'center',
          padding: '0 32px',
          zIndex: 5,
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 28,
            fontWeight: 700,
            color: '#F8FAFC',
          }}
        >
          {headline}
        </p>
        <p
          style={{
            margin: '6px 0 0',
            fontSize: 18,
            color: '#94A3B8',
          }}
        >
          {subcopy}
        </p>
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

  const lineProgress = interpolate(frame, [10, 115], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        flex: 1,
        marginTop: 22,
        borderRadius: 18,
        border: '1px solid rgba(148, 163, 184, 0.25)',
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        padding: 36,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <span
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#FCD34D',
            backgroundColor: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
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
        <div
          style={{
            position: 'absolute',
            left: '10%',
            right: '10%',
            top: '50%',
            height: 5,
            backgroundColor: 'rgba(148, 163, 184, 0.2)',
            borderRadius: 999,
            zIndex: 0,
          }}
        >
          <div
            style={{
              width: `${lineProgress * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #38BDF8, #4F46E5, #10B981)',
              borderRadius: 999,
              boxShadow: '0 0 18px rgba(56, 189, 248, 0.7)',
            }}
          />
        </div>

        {WORKFLOW_NODES.map((node, idx) => {
          const cardSpring = spring({
            fps,
            frame: Math.max(0, frame - idx * 14),
            config: { damping: 13, stiffness: 140 },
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
                transform: `translateY(${interpolate(cardSpring, [0, 1], [32, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.88, 1])})`,
                boxShadow: '0 20px 44px rgba(0,0,0,0.45)',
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
                  fontSize: 23,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {node.step}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 15,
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
  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const slideIn = interpolate(frame, [0, 10], [28, 0], {
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationFrames - 8), durationFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        transform: `translateX(${slideIn}px)`,
      }}
    >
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
        marginTop: 16,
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
