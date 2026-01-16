import { ALWAYS_VISIBLE_FIELDS, getAllStudentFields } from './student-fields';

export interface FilterOptions {
  alwaysInclude?: string[];
  stripNulls?: boolean;
}

export function filterObjectByFields<T extends Record<string, any>>(
  data: T,
  allowedFields: string[],
  options: FilterOptions = {}
): Partial<T> {
  const { alwaysInclude = [], stripNulls = false } = options;

  const hasWildcard = allowedFields.includes('*');
  if (hasWildcard) {
    return data;
  }

  const fieldsToInclude = new Set([...allowedFields, ...alwaysInclude]);
  const filtered: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    if (fieldsToInclude.has(key)) {
      if (stripNulls && value === null) {
        continue;
      }
      filtered[key] = value;
    }
  }

  return filtered as Partial<T>;
}

export function filterArrayByFields<T extends Record<string, any>>(
  data: T[],
  allowedFields: string[],
  options: FilterOptions = {}
): Partial<T>[] {
  return data.map((item) => filterObjectByFields(item, allowedFields, options));
}

export function filterStudentData<T extends Record<string, any>>(
  data: T,
  allowedFields: string[]
): Partial<T> & { _allowedFields: string[] } {
  const hasWildcard = allowedFields.includes('*');

  if (hasWildcard) {
    return {
      ...data,
      _allowedFields: getAllStudentFields(),
    };
  }

  const effectiveFields = [...new Set([...ALWAYS_VISIBLE_FIELDS, ...allowedFields])];
  const filtered = filterObjectByFields(data, effectiveFields);

  return {
    ...filtered,
    _allowedFields: effectiveFields,
  } as Partial<T> & { _allowedFields: string[] };
}

export function filterStudentsListData<T extends Record<string, any>>(
  data: T[],
  allowedFields: string[]
): { data: Partial<T>[]; allowedFields: string[] } {
  const hasWildcard = allowedFields.includes('*');

  if (hasWildcard) {
    return {
      data,
      allowedFields: getAllStudentFields(),
    };
  }

  const effectiveFields = [...new Set([...ALWAYS_VISIBLE_FIELDS, ...allowedFields])];
  const filtered = filterArrayByFields(data, effectiveFields);

  return {
    data: filtered,
    allowedFields: effectiveFields,
  };
}

export function filterNestedFields<T extends Record<string, any>>(
  data: T,
  allowedFields: string[],
  nestedPath: string
): T {
  const hasWildcard = allowedFields.includes('*');
  if (hasWildcard) return data;

  const nestedAllowedFields = allowedFields
    .filter((f) => f.startsWith(`${nestedPath}.`))
    .map((f) => f.substring(nestedPath.length + 1));

  if (nestedAllowedFields.length === 0) {
    const result = { ...data };
    delete (result as any)[nestedPath];
    return result;
  }

  const nestedData = (data as any)[nestedPath];
  if (!nestedData) return data;

  if (Array.isArray(nestedData)) {
    return {
      ...data,
      [nestedPath]: filterArrayByFields(nestedData, nestedAllowedFields),
    };
  }

  return {
    ...data,
    [nestedPath]: filterObjectByFields(nestedData, nestedAllowedFields),
  };
}

export function isFieldAllowed(fieldName: string, allowedFields: string[]): boolean {
  if (allowedFields.includes('*')) return true;
  if (ALWAYS_VISIBLE_FIELDS.includes(fieldName)) return true;
  return allowedFields.includes(fieldName);
}

export function getEffectiveAllowedFields(
  viewFields: string[],
  updateFields: string[]
): { viewOnly: string[]; editable: string[]; hidden: string[] } {
  const allStudentFields = getAllStudentFields();
  const hasViewWildcard = viewFields.includes('*');
  const hasUpdateWildcard = updateFields.includes('*');

  const effectiveViewFields = hasViewWildcard
    ? allStudentFields
    : [...new Set([...ALWAYS_VISIBLE_FIELDS, ...viewFields])];

  const effectiveUpdateFields = hasUpdateWildcard
    ? allStudentFields.filter((f) => !ALWAYS_VISIBLE_FIELDS.includes(f) || f === 'photo_url')
    : updateFields;

  const viewOnly = effectiveViewFields.filter(
    (f) => !effectiveUpdateFields.includes(f) && !ALWAYS_VISIBLE_FIELDS.includes(f)
  );
  const editable = effectiveUpdateFields.filter((f) => effectiveViewFields.includes(f));
  const hidden = allStudentFields.filter((f) => !effectiveViewFields.includes(f));

  return { viewOnly, editable, hidden };
}

export function stripRestrictedFieldsFromUpdate<T extends Record<string, any>>(
  data: T,
  allowedUpdateFields: string[]
): Partial<T> {
  const hasWildcard = allowedUpdateFields.includes('*');
  if (hasWildcard) return data;

  const notEditable = [...ALWAYS_VISIBLE_FIELDS.filter((f) => f !== 'photo_url'), 'id', 'created_at', 'updated_at', 'deleted_at', 'user_id'];
  const filtered: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    if (allowedUpdateFields.includes(key) && !notEditable.includes(key)) {
      filtered[key] = value;
    }
  }

  return filtered as Partial<T>;
}
