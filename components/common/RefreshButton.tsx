'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useDataCache, type ModuleKey } from '@/contexts/DataCacheContext';
import { cn } from '@/lib/utils';

interface RefreshButtonProps {
  module: ModuleKey;
  onRefresh?: () => void;
  className?: string;
  showLastUpdated?: boolean;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function RefreshButton({
  module,
  onRefresh,
  className,
  showLastUpdated = true,
  variant = 'outline',
  size = 'default',
}: RefreshButtonProps) {
  const { refreshModule, isRefreshing, getLastUpdatedText } = useDataCache();

  const handleRefresh = async () => {
    await refreshModule(module);
    onRefresh?.();
  };

  const refreshing = isRefreshing(module);
  const lastUpdated = getLastUpdatedText(module);

  if (size === 'icon') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={variant}
              size="icon"
              onClick={handleRefresh}
              disabled={refreshing}
              className={className}
            >
              <RefreshCw
                className={cn('h-4 w-4', refreshing && 'animate-spin')}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-sm">
            {lastUpdated ? (
              <div>
                <p className="font-medium">Refresh data</p>
                <p className="text-muted-foreground">{lastUpdated.exact}</p>
              </div>
            ) : (
              'Refresh data'
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={variant}
            size={size}
            onClick={handleRefresh}
            disabled={refreshing}
            className={cn('gap-2', className)}
          >
            <RefreshCw
              className={cn('h-4 w-4', refreshing && 'animate-spin')}
            />
            {showLastUpdated && lastUpdated ? (
              <span className="text-muted-foreground text-xs">
                Last updated: {lastUpdated.relative}
              </span>
            ) : (
              <span>Refresh</span>
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {lastUpdated ? lastUpdated.exact : 'Click to refresh data'}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
