'use client';

import { X, Download, Printer, Trash2, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BulkActionsBarProps {
  selectedCount: number;
  permissions: Record<string, unknown> | null;
  onClearSelection: () => void;
  onBulkDelete?: () => void;
  onBulkExport?: () => void;
  onBulkPrint?: () => void;
  onBulkArchive?: () => void;
}

export function BulkActionsBar({
  selectedCount,
  permissions,
  onClearSelection,
  onBulkDelete,
  onBulkExport,
  onBulkPrint,
  onBulkArchive,
}: BulkActionsBarProps) {
  const hasPermission = (action: string) => {
    return permissions && permissions[action] !== undefined;
  };

  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-3 bg-background border rounded-lg shadow-lg px-4 py-3">
        <div className="flex items-center gap-2 pr-3 border-r">
          <span className="text-sm font-medium">
            {selectedCount} student{selectedCount !== 1 ? 's' : ''} selected
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onClearSelection}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Clear selection</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('export') && onBulkExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBulkExport}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          )}

          {hasPermission('print') && onBulkPrint && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBulkPrint}
              className="gap-2"
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
          )}

          {hasPermission('archive') && onBulkArchive && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBulkArchive}
              className="gap-2"
            >
              <Archive className="h-4 w-4" />
              Archive
            </Button>
          )}

          {hasPermission('delete') && onBulkDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={onBulkDelete}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
