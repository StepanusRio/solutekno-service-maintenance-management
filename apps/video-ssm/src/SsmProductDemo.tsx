import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  Floating3DCardsStage,
  ProgressFooter,
  SceneTransitionWrapper,
  WorkflowIllustrationScene,
} from './components/MotionPrimitives';
import {
  ModuleAdminTutorialScene,
  ModuleAssetsTutorialScene,
  ModuleAuthTutorialScene,
  ModuleDashboardTutorialScene,
  ModuleDispatchMyWorkScene,
  ModuleReportsTutorialScene,
  ModuleWorkOrderCreateTutorialScene,
} from './components/ModuleTutorialScenes';
import { KineticModuleHeader, ViralBackground } from './components/ViralMotionUi';

type ViralSceneKind =
  | 'hero'
  | 'workflow'
  | 'auth'
  | 'dashboard'
  | 'create-wo'
  | 'dispatch-my-work'
  | 'assets'
  | 'reports'
  | 'admin'
  | 'outro';

interface ViralSceneConfig {
  kind: ViralSceneKind;
  badge: string;
  title: string;
  subtitle: string;
  chapter: string;
  durationFrames: number;
}

const MAIN_SCENES: ViralSceneConfig[] = [
  {
    kind: 'hero',
    badge: 'Solutekno · Business Software Specialist',
    title: 'Service & Maintenance Management (SSM)',
    subtitle:
      'Panduan lengkap 7 modul operasional: dari fungsi inti hingga tutorial langkah pengisian form.',
    chapter: '01 / Pengenalan SSM',
    durationFrames: 300,
  },
  {
    kind: 'workflow',
    badge: 'Alur Kerja Terintegrasi',
    title: 'Dari Laporan Gangguan ke Penutupan Terverifikasi',
    subtitle:
      'Requester, Service Manager, Technician, dan Admin terhubung dalam satu audit trail.',
    chapter: '02 / Alur End-to-End',
    durationFrames: 360,
  },
  {
    kind: 'auth',
    badge: 'Modul 01 · Auth, RBAC & Profile',
    title: 'Sign In Aman & Ganti Password Mandiri (/profile)',
    subtitle:
      'Fungsi kontrol akses 4 role dan tutorial login serta pembaruan password pengguna.',
    chapter: '03 / Modul 01: Auth & Profile',
    durationFrames: 720,
  },
  {
    kind: 'dashboard',
    badge: 'Modul 02 · Operational Dashboard',
    title: 'KPI Real-Time, Grafik Interaktif & Aging Backlog',
    subtitle:
      'Fungsi monitoring SLA dan tutorial filter serta drill-down grafik ke daftar Work Order.',
    chapter: '04 / Modul 02: Dashboard',
    durationFrames: 840,
  },
  {
    kind: 'create-wo',
    badge: 'Modul 03 · Create Work Order',
    title: 'Tutorial Pengisian Tiket Maintenance Baru',
    subtitle:
      'Cara mengisi Subject, Category, Priority, Related Asset, Due Date, dan Description.',
    chapter: '05 / Modul 03: Buat Work Order',
    durationFrames: 1020,
  },
  {
    kind: 'dispatch-my-work',
    badge: 'Modul 04 · Dispatch & My Work',
    title: 'Penugasan Manager & Eksekusi Teknisi (/my-work)',
    subtitle:
      'Tutorial Assign teknisi, update status IN_PROGRESS, Post Note, hingga Resolution Summary.',
    chapter: '06 / Modul 04: Dispatch & My Work',
    durationFrames: 1080,
  },
  {
    kind: 'assets',
    badge: 'Modul 05 · Asset Register',
    title: 'Inventaris Peralatan & Kondisi Kesiapan (/assets)',
    subtitle:
      'Fungsi pelacakan kondisi aset dan tutorial registrasi Asset Code, Location, dan Category.',
    chapter: '07 / Modul 05: Assets',
    durationFrames: 960,
  },
  {
    kind: 'reports',
    badge: 'Modul 06 · Reports & CSV Export',
    title: 'Analisis Beban Kerja Tim & Ekspor CSV (/reports)',
    subtitle:
      'Atribusi snapshot RESOLVED-time (M7.4) dan tutorial filter hingga unduh laporan CSV.',
    chapter: '08 / Modul 06: Reports & CSV',
    durationFrames: 780,
  },
  {
    kind: 'admin',
    badge: 'Modul 07 · Master Data Admin',
    title: 'Manajemen Users, Teams & Categories (/administration)',
    subtitle:
      'Tutorial khusus Admin untuk membuat akun pengguna, menetapkan role, dan tim teknisi.',
    chapter: '09 / Modul 07: Administration',
    durationFrames: 780,
  },
  {
    kind: 'outro',
    badge: 'Solutekno · PT Prima Teknik (Simulasi)',
    title: 'Siap Menstandarkan Operasional Maintenance Anda?',
    subtitle:
      'Dataset simulasi PT Prima Teknik. Jadwalkan konsultasi & live demo di solutekno.my.id.',
    chapter: '10 / Penutup & CTA',
    durationFrames: 360,
  },
];

function renderSceneBody(kind: ViralSceneKind) {
  switch (kind) {
    case 'workflow':
      return <WorkflowIllustrationScene />;
    case 'auth':
      return <ModuleAuthTutorialScene />;
    case 'dashboard':
      return <ModuleDashboardTutorialScene />;
    case 'create-wo':
      return <ModuleWorkOrderCreateTutorialScene />;
    case 'dispatch-my-work':
      return <ModuleDispatchMyWorkScene />;
    case 'assets':
      return <ModuleAssetsTutorialScene />;
    case 'reports':
      return <ModuleReportsTutorialScene />;
    case 'admin':
      return <ModuleAdminTutorialScene />;
    case 'outro':
      return (
        <Floating3DCardsStage
          headline="7 Modul Terintegrasi · Siap Untuk Tim Operasional Anda"
          subcopy="Kunjungi solutekno.my.id untuk menjadwalkan sesi discovery & walkthrough bersama Solutekno."
        />
      );
    case 'hero':
    default:
      return (
        <Floating3DCardsStage
          headline="Auth · Dashboard · Work Orders · My Work · Assets · Reports · Admin"
          subcopy="Rich Motion Product Walkthrough — Fungsi Setiap Modul & Tutorial Pengisian Langkah demi Langkah"
        />
      );
  }
}

function SceneRenderer({
  scene,
  totalFrames,
  globalFrame,
}: {
  scene: ViralSceneConfig;
  totalFrames: number;
  globalFrame: number;
}) {
  return (
    <SceneTransitionWrapper durationFrames={scene.durationFrames}>
      <AbsoluteFill
        style={{
          padding: '36px 52px 24px',
          fontFamily: 'Inter, system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <KineticModuleHeader
          badge={scene.badge}
          title={scene.title}
          subtitle={scene.subtitle}
        />
        {renderSceneBody(scene.kind)}
        <ProgressFooter
          currentChapter={scene.chapter}
          totalFrames={totalFrames}
          globalFrame={globalFrame}
        />
      </AbsoluteFill>
    </SceneTransitionWrapper>
  );
}

function CompositionRunner({ scenes }: { scenes: ViralSceneConfig[] }) {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  let offset = 0;
  return (
    <AbsoluteFill>
      <ViralBackground />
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
  const shortScenes: ViralSceneConfig[] = [
    { ...MAIN_SCENES[0], durationFrames: 150 },
    { ...MAIN_SCENES[3], durationFrames: 300 },
    { ...MAIN_SCENES[4], durationFrames: 330 },
    { ...MAIN_SCENES[5], durationFrames: 330 },
    { ...MAIN_SCENES[9], durationFrames: 240 },
  ];
  return <CompositionRunner scenes={shortScenes} />;
}
