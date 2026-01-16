'use client';

import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO, isValid } from 'date-fns';

interface FieldDisplayProps {
  label: string;
  value: any;
  fieldName: string;
  allowedFields: string[];
  type?: 'text' | 'date' | 'email' | 'phone' | 'badge' | 'currency';
  className?: string;
  emptyText?: string;
}

export function FieldDisplay({
  label,
  value,
  fieldName,
  allowedFields,
  type = 'text',
  className,
  emptyText = '-',
}: FieldDisplayProps) {
  const isAllowed = allowedFields.includes('*') || allowedFields.includes(fieldName);

  if (!isAllowed) {
    return (
      <div className={cn('space-y-1', className)}>
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <dd className="flex items-center gap-2 text-sm text-muted-foreground/60 italic">
          <Lock className="h-3 w-3" />
          <span>Access Restricted</span>
        </dd>
      </div>
    );
  }

  const formatValue = () => {
    if (value === null || value === undefined || value === '') {
      return emptyText;
    }

    switch (type) {
      case 'date':
        try {
          const date = typeof value === 'string' ? parseISO(value) : value;
          return isValid(date) ? format(date, 'dd MMM yyyy') : emptyText;
        } catch {
          return emptyText;
        }
      case 'email':
        return (
          <a href={`mailto:${value}`} className="text-blue-600 hover:underline">
            {value}
          </a>
        );
      case 'phone':
        return (
          <a href={`tel:${value}`} className="text-blue-600 hover:underline">
            {value}
          </a>
        );
      case 'currency':
        return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
        }).format(value);
      case 'badge':
        return (
          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-800 capitalize">
            {String(value).replace(/_/g, ' ')}
          </span>
        );
      default:
        return String(value);
    }
  };

  return (
    <div className={cn('space-y-1', className)}>
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{formatValue()}</dd>
    </div>
  );
}

interface FieldGroupProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function FieldGroup({ title, icon, children, className }: FieldGroupProps) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center gap-2 border-b pb-2">
        {icon}
        <h3 className="font-semibold text-base">{title}</h3>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </dl>
    </div>
  );
}
