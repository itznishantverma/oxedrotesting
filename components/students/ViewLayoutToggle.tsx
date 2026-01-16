'use client';

import { LayoutGrid, Table2, List, Rows3 } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ViewMode } from '@/lib/types/student-views';

interface ViewLayoutToggleProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

const viewOptions: { value: ViewMode; icon: React.ElementType; label: string }[] = [
  { value: 'table', icon: Table2, label: 'Table View' },
  { value: 'grid', icon: LayoutGrid, label: 'Grid View' },
  { value: 'list', icon: List, label: 'List View' },
  { value: 'compact', icon: Rows3, label: 'Compact View' },
];

export function ViewLayoutToggle({ value, onChange }: ViewLayoutToggleProps) {
  return (
    <TooltipProvider>
      <ToggleGroup
        type="single"
        value={value}
        onValueChange={(newValue) => {
          if (newValue) onChange(newValue as ViewMode);
        }}
        className="border rounded-lg p-1"
      >
        {viewOptions.map(({ value: optionValue, icon: Icon, label }) => (
          <Tooltip key={optionValue}>
            <TooltipTrigger asChild>
              <ToggleGroupItem
                value={optionValue}
                aria-label={label}
                className="h-8 w-8 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                <Icon className="h-4 w-4" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>
              <p>{label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </ToggleGroup>
    </TooltipProvider>
  );
}
