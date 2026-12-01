import { WorkOrderStatus } from '@ssm/shared-types';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-6 px-6 py-16">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wider text-slate-500">
          Solutekno Portfolio Concept (PT Prima Teknik Demo)
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Service &amp; Maintenance Management
        </h1>
        <p className="text-base text-slate-600">
          Monorepo foundation is ready. Initial work-order status:{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm font-mono text-slate-800">
            {WorkOrderStatus.OPEN}
          </code>
        </p>
      </div>
    </main>
  );
}
