'use client';

import { Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { format, parseISO, isValid } from 'date-fns';

interface EditableFieldProps {
  name: string;
  label: string;
  value: any;
  onChange: (name: string, value: any) => void;
  viewFields: string[];
  updateFields: string[];
  type?: 'text' | 'email' | 'tel' | 'date' | 'textarea' | 'select';
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export function EditableField({
  name,
  label,
  value,
  onChange,
  viewFields,
  updateFields,
  type = 'text',
  options = [],
  placeholder,
  required,
  className,
}: EditableFieldProps) {
  const canView = viewFields.includes('*') || viewFields.includes(name);
  const canEdit = updateFields.includes('*') || updateFields.includes(name);

  if (!canView) {
    return (
      <div className={cn('space-y-2', className)}>
        <Label className="text-muted-foreground">{label}</Label>
        <div className="flex items-center gap-2 h-10 px-3 border rounded-md bg-slate-50 text-muted-foreground/60 text-sm">
          <Lock className="h-3 w-3" />
          <span className="italic">Access Restricted</span>
        </div>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className={cn('space-y-2', className)}>
        <Label className="text-muted-foreground flex items-center gap-2">
          {label}
          <Lock className="h-3 w-3 text-muted-foreground/50" />
        </Label>
        <div className="h-10 px-3 py-2 border rounded-md bg-slate-50 text-sm">
          {formatReadOnlyValue(value, type)}
        </div>
      </div>
    );
  }

  const handleChange = (newValue: any) => {
    onChange(name, newValue);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={name}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {renderInput(type, {
        name,
        value,
        placeholder,
        options,
        onChange: handleChange,
      })}
    </div>
  );
}

function formatReadOnlyValue(value: any, type: string): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  switch (type) {
    case 'date':
      try {
        const date = typeof value === 'string' ? parseISO(value) : value;
        return isValid(date) ? format(date, 'dd MMM yyyy') : '-';
      } catch {
        return '-';
      }
    default:
      return String(value);
  }
}

function renderInput(
  type: string,
  props: {
    name: string;
    value: any;
    placeholder?: string;
    options?: { value: string; label: string }[];
    onChange: (value: any) => void;
  }
) {
  const { name, value, placeholder, options = [], onChange } = props;

  switch (type) {
    case 'textarea':
      return (
        <Textarea
          id={name}
          name={name}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
        />
      );
    case 'select':
      return (
        <Select value={value || ''} onValueChange={onChange}>
          <SelectTrigger>
            <SelectValue placeholder={placeholder || 'Select...'} />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case 'date':
      return (
        <Input
          type="date"
          id={name}
          name={name}
          value={value ? value.split('T')[0] : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    default:
      return (
        <Input
          type={type}
          id={name}
          name={name}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      );
  }
}

interface EditFieldGroupProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function EditFieldGroup({ title, icon, children, className }: EditFieldGroupProps) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center gap-2 border-b pb-2">
        {icon}
        <h3 className="font-semibold text-base">{title}</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </div>
    </div>
  );
}
