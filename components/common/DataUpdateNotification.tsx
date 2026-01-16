'use client';

import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DataUpdateNotificationProps {
  show: boolean;
  onRefresh: () => void;
  onDismiss: () => void;
  className?: string;
}

export function DataUpdateNotification({
  show,
  onRefresh,
  onDismiss,
  className,
}: DataUpdateNotificationProps) {
  if (!show) return null;

  return (
    <div
      className={cn(
        'fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300',
        className
      )}
    >
      <div className="flex items-center gap-3 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-700">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <span className="text-sm font-medium">Student data has been updated</span>
        </div>
        <div className="flex items-center gap-2 ml-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={onRefresh}
            className="h-7 px-3 bg-white text-slate-900 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onDismiss}
            className="h-7 w-7 p-0 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
