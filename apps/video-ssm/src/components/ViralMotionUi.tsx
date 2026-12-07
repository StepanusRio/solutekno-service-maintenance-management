import type { ReactNode } from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export function ViralBackground() {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 70;
  const driftY = Math.cos(frame * 0.012) * 45;

  return (
    <AbsoluteFill style={{ backgroundColor: '#060B16', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: -180,
          background:
            'radial-gradient(circle at 18% 22%, rgba(15,76,129,0.52), transparent 46%), radial-gradient(circle at 82% 78%, rgba(5,150,105,0.3), transparent 46%), radial-gradient(circle at 52% 48%, rgba(56,189,248,0.14), transparent 55%)',
          transform: `translate(${driftX}px, ${driftY}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    </AbsoluteFill>
  );
}

export function KineticModuleHeader({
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

  const b = spring({ fps, frame, config: { damping: 14, stiffness: 180 } });
  const t = spring({
    fps,
    frame: Math.max(0, frame - 4),
    config: { damping: 14, stiffness: 160 },
  });
  const s = spring({
    fps,
    frame: Math.max(0, frame - 9),
    config: { damping: 16, stiffness: 140 },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div
        style={{
          opacity: b,
          transform: `translateY(${interpolate(b, [0, 1], [12, 0])}px)`,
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
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}
        >
          {badge}
        </span>
      </div>

      <div style={{ overflow: 'hidden' }}>
        <h1
          style={{
            fontSize: 42,
            fontWeight: 800,
            margin: 0,
            color: '#F8FAFC',
            letterSpacing: '-0.025em',
            transform: `translateY(${interpolate(t, [0, 1], [105, 0])}%)`,
            opacity: t,
          }}
        >
          {title}
        </h1>
      </div>

      <div style={{ overflow: 'hidden' }}>
        <p
          style={{
            fontSize: 20,
            color: '#CBD5E1',
            margin: 0,
            maxWidth: 1320,
            lineHeight: 1.35,
            transform: `translateY(${interpolate(s, [0, 1], [100, 0])}%)`,
            opacity: s,
          }}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}

export function AnimatedTypingField({
  label,
  value,
  startFrame,
  durationFrames = 45,
  isPassword = false,
  multiline = false,
}: {
  label: string;
  value: string;
  startFrame: number;
  durationFrames?: number;
  isPassword?: boolean;
  multiline?: boolean;
}) {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - startFrame);
  const progress = Math.min(1, elapsed / Math.max(1, durationFrames));
  const charCount = Math.floor(progress * value.length);
  const shown = isPassword
    ? '•'.repeat(charCount)
    : value.slice(0, charCount);
  const isFocused = frame >= startFrame && frame <= startFrame + durationFrames + 12;
  const cursorBlink = Math.floor(frame / 12) % 2 === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
        {label}
      </span>
      <div
        style={{
          minHeight: multiline ? 64 : 40,
          borderRadius: 8,
          border: isFocused ? '2px solid #0F4C81' : '1px solid #CBD5E1',
          backgroundColor: '#FFFFFF',
          padding: '8px 12px',
          fontSize: 14,
          color: '#0F172A',
          boxShadow: isFocused ? '0 0 0 3px rgba(15, 76, 129, 0.14)' : 'none',
          display: 'flex',
          alignItems: multiline ? 'flex-start' : 'center',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <span>
          {shown}
          {isFocused && cursorBlink ? (
            <span style={{ color: '#0F4C81', fontWeight: 700 }}>|</span>
          ) : null}
        </span>
      </div>
    </div>
  );
}

export function AnimatedSelectField({
  label,
  value,
  selectFrame,
  badgeColor,
}: {
  label: string;
  value: string;
  selectFrame: number;
  badgeColor?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isSelected = frame >= selectFrame;
  const pop = spring({
    fps,
    frame: Math.max(0, frame - selectFrame),
    config: { damping: 14, stiffness: 160 },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
        {label}
      </span>
      <div
        style={{
          height: 40,
          borderRadius: 8,
          border: isSelected ? '2px solid #0F4C81' : '1px solid #CBD5E1',
          backgroundColor: '#FFFFFF',
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 14,
          color: isSelected ? '#0F172A' : '#94A3B8',
        }}
      >
        {isSelected ? (
          <span
            style={{
              fontWeight: 600,
              color: badgeColor ? '#FFFFFF' : '#0F172A',
              backgroundColor: badgeColor ?? 'transparent',
              padding: badgeColor ? '2px 10px' : 0,
              borderRadius: 999,
              fontSize: badgeColor ? 12 : 14,
              transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
            }}
          >
            {value}
          </span>
        ) : (
          <span>Select...</span>
        )}
        <span style={{ color: '#64748B', fontSize: 12 }}>▼</span>
      </div>
    </div>
  );
}

export function AnimatedButton({
  label,
  clickFrame,
  variant = 'primary',
}: {
  label: string;
  clickFrame: number;
  variant?: 'primary' | 'success' | 'outline';
}) {
  const frame = useCurrentFrame();
  const delta = frame - clickFrame;
  const scale =
    delta >= 0 && delta <= 10
      ? interpolate(delta, [0, 4, 10], [1, 0.93, 1])
      : 1;

  const bg =
    variant === 'success'
      ? '#059669'
      : variant === 'outline'
        ? '#FFFFFF'
        : '#0F4C81';
  const color = variant === 'outline' ? '#0F172A' : '#FFFFFF';
  const border = variant === 'outline' ? '1px solid #CBD5E1' : 'none';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px 18px',
        borderRadius: 8,
        backgroundColor: bg,
        color,
        border,
        fontSize: 14,
        fontWeight: 700,
        transform: `scale(${scale})`,
        boxShadow:
          delta >= 0 && delta <= 14
            ? '0 0 0 4px rgba(56, 189, 248, 0.45)'
            : '0 4px 12px rgba(15, 23, 42, 0.12)',
      }}
    >
      {label}
    </div>
  );
}

export function AnimatedToast({
  message,
  appearFrame,
}: {
  message: string;
  appearFrame: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < appearFrame) return null;

  const s = spring({
    fps,
    frame: frame - appearFrame,
    config: { damping: 14, stiffness: 150 },
  });

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 18,
        right: 18,
        backgroundColor: '#065F46',
        border: '1px solid #34D399',
        color: '#ECFDF5',
        padding: '10px 16px',
        borderRadius: 10,
        fontSize: 14,
        fontWeight: 700,
        boxShadow: '0 12px 28px rgba(0,0,0,0.3)',
        opacity: s,
        transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
      }}
    >
      ✓ {message}
    </div>
  );
}

export function PointerCursor({
  waypoints,
}: {
  waypoints: { frame: number; xPct: number; yPct: number; click?: boolean }[];
}) {
  const frame = useCurrentFrame();
  if (waypoints.length === 0) return null;

  let curX = waypoints[0].xPct;
  let curY = waypoints[0].yPct;
  let clickScale = 1;
  let showRipple = false;
  let rippleDelta = 0;

  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      // Smooth ease-in-out
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      curX = interpolate(eased, [0, 1], [a.xPct, b.xPct]);
      curY = interpolate(eased, [0, 1], [a.yPct, b.yPct]);
    } else if (frame > b.frame) {
      curX = b.xPct;
      curY = b.yPct;
    }
  }

  for (const wp of waypoints) {
    if (wp.click && frame >= wp.frame && frame <= wp.frame + 22) {
      const d = frame - wp.frame;
      if (d <= 10) {
        clickScale = interpolate(d, [0, 4, 10], [1, 0.78, 1]);
      }
      showRipple = true;
      rippleDelta = d;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: `${curX}%`,
        top: `${curY}%`,
        zIndex: 30,
        pointerEvents: 'none',
      }}
    >
      {showRipple ? (
        <div
          style={{
            position: 'absolute',
            left: -24,
            top: -24,
            width: 48,
            height: 48,
            borderRadius: '50%',
            border: '3px solid #38BDF8',
            backgroundColor: 'rgba(56, 189, 248, 0.22)',
            transform: `scale(${0.4 + (rippleDelta / 22) * 1.3})`,
            opacity: interpolate(rippleDelta, [0, 22], [0.9, 0]),
          }}
        />
      ) : null}
      <svg
        width="32"
        height="32"
        viewBox="0 0 28 28"
        style={{
          transform: `scale(${clickScale})`,
          transformOrigin: 'top left',
          filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.45))',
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
    </div>
  );
}

export function TutorialFrame({
  moduleTag,
  functionSummary,
  steps,
  activeStepIndex,
  children,
}: {
  moduleTag: string;
  functionSummary: string;
  steps: string[];
  activeStepIndex: number;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    fps,
    frame: Math.max(0, frame - 3),
    config: { damping: 15, stiffness: 125 },
  });
  const floatY = Math.sin(frame * 0.035) * 4;

  return (
    <div
      style={{
        flex: 1,
        marginTop: 18,
        display: 'grid',
        gridTemplateColumns: '0.82fr 1.35fr',
        gap: 26,
        alignItems: 'stretch',
      }}
    >
      {/* Left: Function + Step-by-Step Tutorial Guide */}
      <div
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          borderRadius: 16,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: enter,
          transform: `translateX(${interpolate(enter, [0, 1], [-24, 0])}px)`,
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#38BDF8',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              {moduleTag}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#34D399',
                backgroundColor: 'rgba(5, 150, 105, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                padding: '3px 8px',
                borderRadius: 6,
              }}
            >
              TUTORIAL INTERAKTIF
            </span>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              backgroundColor: 'rgba(30, 41, 59, 0.78)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              marginBottom: 18,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 700,
                color: '#94A3B8',
                textTransform: 'uppercase',
              }}
            >
              Fungsi Modul
            </p>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 15,
                lineHeight: 1.4,
                color: '#F1F5F9',
              }}
            >
              {functionSummary}
            </p>
          </div>

          <p
            style={{
              margin: '0 0 10px',
              fontSize: 12,
              fontWeight: 700,
              color: '#94A3B8',
              textTransform: 'uppercase',
            }}
          >
            Langkah Pengisian &amp; Penggunaan
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {steps.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              const isDone = idx < activeStepIndex;
              return (
                <div
                  key={step}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    backgroundColor: isActive
                      ? 'rgba(15, 76, 129, 0.65)'
                      : 'rgba(30, 41, 59, 0.55)',
                    border: isActive
                      ? '1.5px solid #38BDF8'
                      : isDone
                        ? '1px solid rgba(16, 185, 129, 0.4)'
                        : '1px solid rgba(148, 163, 184, 0.16)',
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                      backgroundColor: isDone
                        ? '#059669'
                        : isActive
                          ? '#38BDF8'
                          : '#334155',
                      color: isActive ? '#0F172A' : '#FFFFFF',
                    }}
                  >
                    {isDone ? '✓' : idx + 1}
                  </span>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#FFFFFF' : '#CBD5E1',
                    }}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>
          Simulasi UI interaktif dibangun langsung dari kontrak form aplikasi SSM.
        </p>
      </div>

      {/* Right: 3D Floating Animated App Mockup */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 18,
          overflow: 'hidden',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          boxShadow: '0 30px 75px rgba(0,0,0,0.65)',
          backgroundColor: '#F8FAFC',
          position: 'relative',
          opacity: enter,
          transform: `perspective(1500px) translateY(${floatY}px) rotateY(${interpolate(enter, [0, 1], [6, -1.5])}deg) scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
        }}
      >
        <div
          style={{
            height: 36,
            backgroundColor: '#1E293B',
            borderBottom: '1px solid #334155',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
          }}
        >
          <div style={{ display: 'flex', gap: 7 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#EF4444' }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10B981' }} />
          </div>
          <span style={{ fontSize: 12, color: '#94A3B8', fontFamily: 'ui-monospace, monospace' }}>
            SSM Operations · PT Prima Teknik
          </span>
          <div style={{ width: 42 }} />
        </div>

        <div style={{ flex: 1, position: 'relative', padding: 24, overflow: 'hidden' }}>
          {children}
        </div>
      </div>
    </div>
  );
}
