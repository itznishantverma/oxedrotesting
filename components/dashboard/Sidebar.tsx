'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useModuleAccess } from '@/hooks/usePermissions';
import { usePrefetchModule } from '@/hooks/usePrefetchModule';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Menu,
  X,
  Users,
  Baby,
  DollarSign,
  Calendar,
  ClipboardCheck,
  BookOpen,
  Calculator,
  Clock,
  FileText,
  Settings,
  UserPlus,
  Bus,
  Bell,
  UserCog,
  Briefcase,
  ClipboardList,
  LucideIcon,
} from 'lucide-react';
import { ModuleCode } from '@/lib/permissions/types';
import { cn } from '@/lib/utils';

interface ModuleConfig {
  code: ModuleCode;
  name: string;
  icon: LucideIcon;
  href: string;
}

interface ExtendedModuleConfig {
  code: ModuleCode;
  name: string;
  icon: LucideIcon;
  href: string;
  isSubModule?: boolean;
  parentCode?: ModuleCode;
}

const MODULE_CONFIGS: ExtendedModuleConfig[] = [
  { code: 'STUDENTS', name: 'Students', icon: Users, href: '/dashboard/students' },
  { code: 'TEACHERS', name: 'Teachers', icon: Users, href: '/dashboard/teachers' },
  { code: 'TEACHERS', name: 'Assignments', icon: ClipboardList, href: '/dashboard/assignments', isSubModule: true, parentCode: 'TEACHERS' },
  { code: 'KIDS', name: 'Kids', icon: Baby, href: '/dashboard/kids' },
  { code: 'FEES', name: 'Fees', icon: DollarSign, href: '/dashboard/fees' },
  { code: 'ATTENDANCE', name: 'Attendance', icon: Calendar, href: '/dashboard/attendance' },
  { code: 'EXAMS', name: 'Exams', icon: ClipboardCheck, href: '/dashboard/exams' },
  { code: 'LIBRARY', name: 'Library', icon: BookOpen, href: '/dashboard/library' },
  { code: 'ACCOUNTING', name: 'Accounting', icon: Calculator, href: '/dashboard/accounting' },
  { code: 'TIMETABLE', name: 'Timetable', icon: Clock, href: '/dashboard/timetable' },
  { code: 'REPORTS', name: 'Reports', icon: FileText, href: '/dashboard/reports' },
  { code: 'ADMISSIONS', name: 'Admissions', icon: UserPlus, href: '/dashboard/admissions' },
  { code: 'TRANSPORT', name: 'Transport', icon: Bus, href: '/dashboard/transport' },
  { code: 'NOTIFICATIONS', name: 'Notifications', icon: Bell, href: '/dashboard/notifications' },
  { code: 'USERS', name: 'Users', icon: UserCog, href: '/dashboard/users' },
  { code: 'STAFF', name: 'Staff', icon: Briefcase, href: '/dashboard/staff' },
  { code: 'SETTINGS', name: 'Settings', icon: Settings, href: '/dashboard/settings' },
];

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();
  const { session } = useAuth();
  const { moduleAccess, loading, error } = useModuleAccess(undefined, session);
  const { handleMouseEnter, handleMouseLeave } = usePrefetchModule();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setIsOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const accessibleModules = MODULE_CONFIGS.filter((module) => {
    if (module.isSubModule && module.parentCode) {
      return moduleAccess[module.parentCode] === true;
    }
    return moduleAccess[module.code] === true;
  });

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  const closeSidebar = () => {
    if (isMobile) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={toggleSidebar}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 h-screen bg-white border-r z-40 transition-all duration-300',
          isMobile ? (isOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0',
          'md:w-16 md:hover:w-64 group'
        )}
      >
        <div className="flex flex-col h-full">
          <div className="h-16 flex items-center justify-center border-b">
            <div className="flex items-center space-x-2 px-4">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">ERP</span>
              </div>
              <span className="font-bold text-lg hidden md:group-hover:block md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                School ERP
              </span>
            </div>
          </div>

          <ScrollArea className="flex-1 py-4">
            {loading ? (
              <div className="space-y-2 px-2">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <nav className="space-y-1 px-2">
                {accessibleModules.map((module) => {
                  const Icon = module.icon;
                  const isActive = pathname === module.href ||
                    (pathname.startsWith(module.href) && module.href !== '/dashboard/teachers');

                  return (
                    <Link
                      key={`${module.code}-${module.href}`}
                      href={module.href}
                      onClick={closeSidebar}
                      onMouseEnter={() => handleMouseEnter(module.code)}
                      onMouseLeave={handleMouseLeave}
                      prefetch={true}
                      className={cn(
                        'flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors',
                        'md:justify-center md:group-hover:justify-start',
                        module.isSubModule && 'pl-6',
                        isActive
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-100'
                      )}
                      title={module.name}
                    >
                      <Icon className="h-5 w-5 flex-shrink-0" />
                      <span className="md:hidden md:group-hover:block">
                        {module.name}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </ScrollArea>

          {!loading && error && (
            <div className="p-4 text-center text-sm text-red-600">
              <p className="md:hidden md:group-hover:block">
                Error loading modules
              </p>
            </div>
          )}

          {!loading && !error && accessibleModules.length === 0 && (
            <div className="p-4 text-center text-sm text-slate-500">
              <p className="md:hidden md:group-hover:block">
                No modules available
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
