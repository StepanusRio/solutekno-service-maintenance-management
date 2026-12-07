import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  AnimatedButton,
  AnimatedSelectField,
  AnimatedToast,
  AnimatedTypingField,
  PointerCursor,
  TutorialFrame,
} from './ViralMotionUi';

export function ModuleAuthTutorialScene() {
  const frame = useCurrentFrame();
  const activeStep =
    frame < 160 ? 0 : frame < 340 ? 1 : frame < 540 ? 2 : 3;

  return (
    <TutorialFrame
      moduleTag="Module 01 · Auth, RBAC & Profile"
      functionSummary="Mengamankan akses portal berdasarkan 4 role (Requester, Technician, Manager, Admin) dengan JWT HTTP-only cookies serta ganti password mandiri di /profile."
      steps={[
        'Masukkan Email Address organisasi',
        'Masukkan Password & klik Sign In to Portal',
        'Akses /profile untuk melihat detail akun & role',
        'Isi Current & New Password (8–128 karakter) -> Update',
      ]}
      activeStepIndex={activeStep}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, height: '100%' }}>
        {/* Left Mock Card: Login */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
            Sign In (/login)
          </div>
          <AnimatedTypingField
            label="Email Address"
            value="pic@primateknik.demo"
            startFrame={25}
            durationFrames={75}
          />
          <AnimatedTypingField
            label="Password"
            value="MySecurePass123!"
            startFrame={165}
            durationFrames={65}
            isPassword
          />
          <div style={{ marginTop: 6 }}>
            <AnimatedButton label="Sign In to Portal" clickFrame={275} />
          </div>
        </div>

        {/* Right Mock Card: Profile Change Password */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            border: frame >= 340 ? '2px solid #0F4C81' : '1px solid #E2E8F0',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              Change Password (/profile)
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                backgroundColor: '#EFF6FF',
                color: '#0F4C81',
                padding: '3px 8px',
                borderRadius: 999,
              }}
            >
              SERVICE_MANAGER
            </span>
          </div>
          <AnimatedTypingField
            label="Current Password"
            value="OldPassword123!"
            startFrame={360}
            durationFrames={55}
            isPassword
          />
          <AnimatedTypingField
            label="New Password (8–128 chars)"
            value="NewSecurePass456!"
            startFrame={430}
            durationFrames={55}
            isPassword
          />
          <AnimatedTypingField
            label="Confirm New Password"
            value="NewSecurePass456!"
            startFrame={500}
            durationFrames={55}
            isPassword
          />
          <div style={{ marginTop: 4 }}>
            <AnimatedButton label="Update Password" clickFrame={605} />
          </div>
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 0, xPct: 40, yPct: 80 },
          { frame: 275, xPct: 24, yPct: 68, click: true },
          { frame: 360, xPct: 65, yPct: 35 },
          { frame: 605, xPct: 66, yPct: 82, click: true },
        ]}
      />
      <AnimatedToast message="Password updated & refresh tokens rotated." appearFrame={620} />
    </TutorialFrame>
  );
}

export function ModuleDashboardTutorialScene() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeStep = frame < 200 ? 0 : frame < 420 ? 1 : frame < 630 ? 2 : 3;

  const kpiProgress = spring({
    fps,
    frame: Math.max(0, frame - 15),
    config: { damping: 18, stiffness: 85 },
  });

  const kpis = [
    { label: 'Total Cohort', val: Math.round(51 * kpiProgress), color: '#0F4C81' },
    { label: 'Active Backlog', val: Math.round(26 * kpiProgress), color: '#D97706' },
    { label: 'Overdue', val: Math.round(2 * kpiProgress), color: '#DC2626' },
    { label: 'Completion Rate', val: `${(25.5 * kpiProgress).toFixed(1)}%`, color: '#059669' },
  ];

  const bars = [
    { label: '0-1d', h: 72, color: '#059669' },
    { label: '2-3d', h: 98, color: '#0F4C81' },
    { label: '4-7d', h: 58, color: '#D97706' },
    { label: '8-14d', h: 42, color: '#EA580C' },
    { label: '>14d', h: 28, color: '#DC2626' },
  ];

  const filterSelected = frame >= 240;

  return (
    <TutorialFrame
      moduleTag="Module 02 · Operational Dashboard"
      functionSummary="Memberikan visibilitas real-time atas 10 KPI, distribusi status & prioritas, tren Created vs Resolved, serta aging backlog zona waktu Asia/Jakarta."
      steps={[
        'Pantau KPI ringkasan (Total, Backlog, Overdue, Completion Rate)',
        'Filter rentang tanggal, Team, Technician, atau Priority',
        'Klik segmen chart Status / Priority untuk drill-down ke Work Orders',
        'Evaluasi Aging Buckets (0-1d s.d. >14d) sebelum melewati SLA',
      ]}
      activeStepIndex={activeStep}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
        {/* Filter bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            backgroundColor: '#FFFFFF',
            padding: 12,
            borderRadius: 10,
            border: '1px solid #E2E8F0',
          }}
        >
          <AnimatedSelectField label="Team" value="HVAC & Mechanical" selectFrame={240} />
          <AnimatedSelectField label="Priority" value="HIGH" selectFrame={290} badgeColor="#D97706" />
          <AnimatedSelectField label="Interval" value="Day (Asia/Jakarta)" selectFrame={120} />
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {kpis.map((k) => (
            <div
              key={k.label}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                padding: 14,
              }}
            >
              <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>{k.label}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: k.color, marginTop: 4 }}>
                {k.val}
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Chart Area */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 14, flex: 1 }}>
          {/* Animated Donut */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              border: frame >= 450 ? '2px solid #0F4C81' : '1px solid #E2E8F0',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              Work Orders by Status
            </div>
            <svg width="140" height="140" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="44" fill="none" stroke="#E2E8F0" strokeWidth="16" />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="#0F4C81"
                strokeWidth="16"
                strokeDasharray={`${140 * kpiProgress} 280`}
                transform="rotate(-90 60 60)"
              />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="#059669"
                strokeWidth="16"
                strokeDasharray={`${95 * kpiProgress} 280`}
                strokeDashoffset={-145}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <span style={{ fontSize: 12, color: '#0F4C81', fontWeight: 600 }}>
              {filterSelected ? 'Filtered: HVAC · HIGH' : 'Click slice to drill down'}
            </span>
          </div>

          {/* Animated Aging Bars */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              Active Backlog Aging Buckets
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: 140, paddingTop: 12 }}>
              {bars.map((b, i) => {
                const s = spring({
                  fps,
                  frame: Math.max(0, frame - (40 + i * 10)),
                  config: { damping: 14, stiffness: 120 },
                });
                return (
                  <div key={b.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div
                      style={{
                        width: 34,
                        height: b.h * s,
                        borderRadius: '6px 6px 0 0',
                        backgroundColor: b.color,
                      }}
                    />
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#475569' }}>{b.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 180, xPct: 22, yPct: 14, click: true },
          { frame: 290, xPct: 50, yPct: 14, click: true },
          { frame: 470, xPct: 25, yPct: 68, click: true },
        ]}
      />
      <AnimatedToast
        message="Drill-down: /work-orders?status=OPEN"
        appearFrame={485}
      />
    </TutorialFrame>
  );
}

export function ModuleWorkOrderCreateTutorialScene() {
  const frame = useCurrentFrame();
  const activeStep =
    frame < 190 ? 0 : frame < 370 ? 1 : frame < 550 ? 2 : frame < 760 ? 3 : 4;

  return (
    <TutorialFrame
      moduleTag="Module 03 · Create Work Order"
      functionSummary="Memungkinkan Requester melaporkan gangguan operasional lengkap dengan kategori, tingkat prioritas, aset terdampak, dan tenggat SLA."
      steps={[
        'Klik "+ New Work Order" dari Dashboard atau /work-orders',
        'Isi Subject gangguan secara ringkas & jelas',
        'Pilih Category (HVAC) dan Priority (HIGH / CRITICAL)',
        'Pilih Related Asset (opsional) & isi Description detail',
        'Klik "Create Work Order" -> Nomor WO otomatis terbit (OPEN)',
      ]}
      activeStepIndex={activeStep}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #CBD5E1',
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          height: '100%',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
              Create Work Order
            </div>
            <div style={{ fontSize: 12, color: '#64748B' }}>
              Submit a new service or maintenance request.
            </div>
          </div>
          {frame >= 820 ? (
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                backgroundColor: '#EFF6FF',
                color: '#0F4C81',
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              WO-2026-000006 · OPEN
            </span>
          ) : null}
        </div>

        <AnimatedTypingField
          label="Subject"
          value="Chiller Unit A vibration alert on Floor 3"
          startFrame={120}
          durationFrames={85}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedSelectField label="Category" value="HVAC" selectFrame={280} />
          <AnimatedSelectField
            label="Priority"
            value="HIGH"
            selectFrame={340}
            badgeColor="#D97706"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedSelectField
            label="Related Asset (Optional)"
            value="AST-HVAC-001 · Daikin VRV Chiller Unit A"
            selectFrame={450}
          />
          <AnimatedSelectField
            label="Due Date (Optional)"
            value="2026-12-09 17:00"
            selectFrame={520}
          />
        </div>

        <AnimatedTypingField
          label="Description"
          value="Abnormal compressor vibration and warm supply air in Room 302."
          startFrame={570}
          durationFrames={120}
          multiline
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 'auto' }}>
          <AnimatedButton label="Cancel" clickFrame={9999} variant="outline" />
          <AnimatedButton label="Create Work Order" clickFrame={790} />
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 0, xPct: 80, yPct: 12 },
          { frame: 280, xPct: 30, yPct: 45, click: true },
          { frame: 340, xPct: 72, yPct: 45, click: true },
          { frame: 450, xPct: 30, yPct: 60, click: true },
          { frame: 790, xPct: 82, yPct: 88, click: true },
        ]}
      />
      <AnimatedToast message="Created WO-2026-000006 (OPEN)" appearFrame={810} />
    </TutorialFrame>
  );
}

export function ModuleDispatchMyWorkScene() {
  const frame = useCurrentFrame();
  const activeStep =
    frame < 220 ? 0 : frame < 460 ? 1 : frame < 720 ? 2 : 3;

  const statusLabel =
    frame < 200
      ? 'OPEN'
      : frame < 420
        ? 'ASSIGNED'
        : frame < 680
          ? 'IN_PROGRESS'
          : frame < 880
            ? 'RESOLVED'
            : 'CLOSED';

  const statusColor =
    statusLabel === 'OPEN'
      ? '#0F4C81'
      : statusLabel === 'ASSIGNED'
        ? '#4F46E5'
        : statusLabel === 'IN_PROGRESS'
          ? '#D97706'
          : statusLabel === 'RESOLVED'
            ? '#059669'
            : '#475569';

  return (
    <TutorialFrame
      moduleTag="Module 04 · Dispatch & My Work"
      functionSummary="Mengatur penugasan teknisi oleh Service Manager, eksekusi pekerjaan di /my-work, pencatatan activity note, hingga verifikasi penutupan tiket."
      steps={[
        'Manager klik Assign -> pilih Tim & Teknisi (status -> ASSIGNED)',
        'Teknisi buka /my-work -> ubah status ke IN_PROGRESS',
        'Teknisi isi Work Note temuan lapangan -> klik Post Note',
        'Isi Resolution Summary -> Mark Resolved -> Manager Close tiket',
      ]}
      activeStepIndex={activeStep}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
        {/* Header bar with live transitioning status */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            padding: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0F4C81', fontFamily: 'monospace' }}>
              WO-2026-000006
            </span>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
              Chiller Unit A vibration alert on Floor 3
            </div>
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 800,
              color: '#FFFFFF',
              backgroundColor: statusColor,
              padding: '5px 14px',
              borderRadius: 999,
            }}
          >
            {statusLabel}
          </span>
        </div>

        {/* Two-column execution cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              1. Manager Dispatch &amp; Note
            </div>
            <AnimatedSelectField
              label="Assigned Technician"
              value="Andi Wijaya (HVAC Technician)"
              selectFrame={130}
            />
            <AnimatedTypingField
              label="Field Activity Note"
              value="Tightened fan belt mounting and cleared condenser filter."
              startFrame={420}
              durationFrames={95}
              multiline
            />
            <div style={{ marginTop: 'auto' }}>
              <AnimatedButton label="Post Note" clickFrame={540} variant="outline" />
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              2. Resolution &amp; Verification
            </div>
            <AnimatedTypingField
              label="Resolution Summary (Required for RESOLVED)"
              value="Fan belt tension restored; supply temp back to 19C."
              startFrame={600}
              durationFrames={90}
              multiline
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
              <AnimatedButton label="Mark Resolved" clickFrame={710} variant="success" />
              <AnimatedButton label="Close Ticket" clickFrame={880} />
            </div>
          </div>
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 130, xPct: 26, yPct: 36, click: true },
          { frame: 540, xPct: 16, yPct: 84, click: true },
          { frame: 710, xPct: 62, yPct: 84, click: true },
          { frame: 880, xPct: 82, yPct: 84, click: true },
        ]}
      />
      <AnimatedToast
        message="WO-2026-000006 verified & CLOSED in audit timeline"
        appearFrame={900}
      />
    </TutorialFrame>
  );
}

export function ModuleAssetsTutorialScene() {
  const frame = useCurrentFrame();
  const activeStep =
    frame < 210 ? 0 : frame < 440 ? 1 : frame < 680 ? 2 : 3;

  return (
    <TutorialFrame
      moduleTag="Module 05 · Asset Register"
      functionSummary="Mengelola daftar aset operasional (HVAC, UPS, IT, Pompa), memantau kondisi kesiapan, dan melihat histori Work Order per peralatan."
      steps={[
        'Buka /assets -> klik "+ Register Asset" (Manager/Admin)',
        'Isi Asset Code unik dan pilih Condition awal',
        'Isi Asset Name, Location, dan Category peralatan',
        'Klik "Create Asset" -> aset siap ditautkan ke Work Order',
      ]}
      activeStepIndex={activeStep}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #CBD5E1',
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          height: '100%',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
          Register Asset (/assets)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedTypingField
            label="Asset Code"
            value="AST-HVAC-005"
            startFrame={90}
            durationFrames={55}
          />
          <AnimatedSelectField
            label="Condition"
            value="NEEDS_MAINTENANCE"
            selectFrame={260}
            badgeColor="#D97706"
          />
        </div>

        <AnimatedTypingField
          label="Asset Name"
          value="Chiller Backup Pump B-02"
          startFrame={360}
          durationFrames={75}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedTypingField
            label="Location"
            value="Building A - Rooftop"
            startFrame={480}
            durationFrames={65}
          />
          <AnimatedSelectField label="Category" value="HVAC" selectFrame={600} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
          <AnimatedButton label="Create Asset" clickFrame={740} />
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 260, xPct: 72, yPct: 28, click: true },
          { frame: 600, xPct: 72, yPct: 68, click: true },
          { frame: 740, xPct: 84, yPct: 88, click: true },
        ]}
      />
      <AnimatedToast message="Asset AST-HVAC-005 registered." appearFrame={760} />
    </TutorialFrame>
  );
}

export function ModuleReportsTutorialScene() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeStep = frame < 220 ? 0 : frame < 480 ? 1 : 2;

  const teams = [
    { name: 'HVAC & Mechanical', active: 6, overdue: 1, resolved: 9 },
    { name: 'IT & Electrical', active: 4, overdue: 1, resolved: 7 },
  ];

  return (
    <TutorialFrame
      moduleTag="Module 06 · Reports & CSV Export"
      functionSummary="Menyajikan laporan performa tim & teknisi berbasis snapshot RESOLVED-time (M7.4) serta ekspor CSV terfilter yang aman dari formula injection."
      steps={[
        'Pilih filter periode, status, tim, atau kategori pada /reports',
        'Buka tab "Team & Technician" untuk grafik Active vs Resolved',
        'Klik "Export CSV" untuk mengunduh laporan UTF-8 siap olah',
      ]}
      activeStepIndex={activeStep}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            padding: 14,
            borderRadius: 10,
            border: '1px solid #E2E8F0',
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            Reports &amp; Analytics (/reports)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <AnimatedButton label="Team & Technician" clickFrame={250} variant="outline" />
            <AnimatedButton label="Export CSV" clickFrame={560} />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 13, color: '#0F4C81', backgroundColor: '#EFF6FF', padding: '8px 12px', borderRadius: 8 }}>
            Atribusi historis memakai snapshot tim/teknisi saat transisi RESOLVED (M7.4).
          </div>
          {teams.map((t, idx) => {
            const s = spring({
              fps,
              frame: Math.max(0, frame - (270 + idx * 25)),
              config: { damping: 14, stiffness: 120 },
            });
            return (
              <div key={t.name} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700 }}>
                  <span>{t.name}</span>
                  <span style={{ color: '#059669' }}>{t.resolved} Resolved · {t.active} Active</span>
                </div>
                <div style={{ display: 'flex', gap: 6, height: 14 }}>
                  <div style={{ width: `${t.active * 8 * s}%`, backgroundColor: '#0F4C81', borderRadius: 4 }} />
                  <div style={{ width: `${t.overdue * 8 * s}%`, backgroundColor: '#DC2626', borderRadius: 4 }} />
                  <div style={{ width: `${t.resolved * 8 * s}%`, backgroundColor: '#059669', borderRadius: 4 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 250, xPct: 62, yPct: 12, click: true },
          { frame: 560, xPct: 86, yPct: 12, click: true },
        ]}
      />
      <AnimatedToast message="work-orders-report.csv downloaded" appearFrame={580} />
    </TutorialFrame>
  );
}

export function ModuleAdminTutorialScene() {
  const frame = useCurrentFrame();
  const activeStep = frame < 240 ? 0 : frame < 520 ? 1 : 2;

  return (
    <TutorialFrame
      moduleTag="Module 07 · Master Data Admin"
      functionSummary="Khusus ADMIN untuk mengelola akun pengguna (role & tim), struktur tim teknisi, dan kategori masalah operasional."
      steps={[
        'Buka /administration/users -> isi Nama, Email & Password (min 8)',
        'Tetapkan Role & Team teknisi -> klik "Create User"',
        'Kelola daftar Teams & Categories dari menu Master Data',
      ]}
      activeStepIndex={activeStep}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #CBD5E1',
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          height: '100%',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
          Create User (/administration/users)
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedTypingField
            label="Full Name"
            value="Rizky Pratama"
            startFrame={80}
            durationFrames={65}
          />
          <AnimatedTypingField
            label="Email"
            value="rizky@primateknik.demo"
            startFrame={160}
            durationFrames={75}
          />
        </div>

        <AnimatedTypingField
          label="Initial Password (min 8 chars)"
          value="TempPass123!"
          startFrame={260}
          durationFrames={60}
          isPassword
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <AnimatedSelectField
            label="Role"
            value="TECHNICIAN"
            selectFrame={380}
            badgeColor="#D97706"
          />
          <AnimatedSelectField
            label="Assigned Team"
            value="IT & Electrical"
            selectFrame={480}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
          <AnimatedButton label="Create User" clickFrame={640} />
        </div>
      </div>

      <PointerCursor
        waypoints={[
          { frame: 380, xPct: 30, yPct: 68, click: true },
          { frame: 480, xPct: 72, yPct: 68, click: true },
          { frame: 640, xPct: 84, yPct: 88, click: true },
        ]}
      />
      <AnimatedToast message="User Rizky Pratama created (TECHNICIAN)" appearFrame={660} />
    </TutorialFrame>
  );
}
