export function generateAutoEmail(uniqueId: string, domain: string = 'gmail.com'): string {
  return `oxedro+${uniqueId}@${domain}`;
}

export function previewEmail(roleCode: string, nextNumber: number): string {
  const uniqueId = `${roleCode}${String(nextNumber).padStart(6, '0')}`;
  return generateAutoEmail(uniqueId);
}

export function extractUniqueIdFromEmail(email: string): string | null {
  const match = email.match(/oxedro\+([^@]+)@/);
  return match ? match[1] : null;
}
