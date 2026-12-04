'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Tags,
  Users,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react';
import { UserRole } from '@ssm/shared-types';
import { useCurrentUser, useLogoutMutation } from '@/features/auth/use-auth';
import { canReadUsers } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { Button, Skeleton } from '@/components/ui/primitives';
import { RoleBadge } from '@/components/ui/status-badges';

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  visible?: boolean;
}

function SidebarNavLinks({
  items,
  onNavigate,
}: {
  items: NavItem[];
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-[#0F4C81] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: user, isLoading } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const myWorkLabel =
    user?.role === UserRole.TECHNICIAN
      ? 'My Assigned Work'
      : user?.role === UserRole.REQUESTER
        ? 'My Requests'
        : 'My Work';

  const primaryNav: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Work Orders',
      href: '/work-orders',
      icon: ClipboardList,
    },
    {
      label: myWorkLabel,
      href: '/my-work',
      icon: Briefcase,
    },
    {
      label: 'Assets',
      href: '/assets',
      icon: Wrench,
    },
    {
      label: 'Reports',
      href: '/reports',
      icon: BarChart3,
    },
  ];

  const adminNav: NavItem[] = [
    {
      label: 'Users',
      href: '/administration/users',
      icon: Users,
      visible: canReadUsers(user?.role),
    },
    {
      label: 'Teams',
      href: '/administration/teams',
      icon: UsersRound,
      visible: true,
    },
    {
      label: 'Categories',
      href: '/administration/categories',
      icon: Tags,
      visible: true,
    },
  ].filter((item) => item.visible !== false);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/login');
  };

  const renderNavLinks = (items: NavItem[]) => (
    <Suspense
      fallback={
        <div className="space-y-1">
          {items.map((item) => (
            <Skeleton key={item.href} className="h-10 w-full" />
          ))}
        </div>
      }
    >
      <SidebarNavLinks
        items={items}
        onNavigate={() => setMobileOpen(false)}
      />
    </Suspense>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F4C81] text-white">
            <FolderKanban className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              SSM Operations
            </p>
            <p className="truncate text-xs text-slate-600">PT Prima Teknik</p>
          </div>
        </div>

        <nav aria-label="Main navigation" className="space-y-6 px-3">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Operations
            </p>
            <div className="space-y-1">{renderNavLinks(primaryNav)}</div>
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Master Data
            </p>
            <div className="space-y-1">{renderNavLinks(adminNav)}</div>
          </div>
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 p-4">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Building2 className="h-3.5 w-3.5 text-[#0F4C81]" aria-hidden="true" />
            <span>Fictional Portfolio Demo</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            PT Prima Teknik is a fictional company dataset built for service
            &amp; maintenance workflow demonstration.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
          >
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Service &amp; Maintenance Management
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link
                  href="/profile"
                  aria-label="My Profile & Password"
                  className="flex items-center gap-2 rounded-md px-2 py-1 text-right transition-colors hover:bg-slate-100"
                >
                  <KeyRound
                    className="h-4 w-4 text-slate-500 sm:hidden"
                    aria-hidden="true"
                  />
                  <div className="hidden sm:block">
                    <p className="text-sm font-medium text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-600">{user.email}</p>
                  </div>
                </Link>
                <RoleBadge role={user.role} />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-8 w-20" />
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
