'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Check, Eye, EyeOff, Download, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Parent } from '@/lib/types/parents';

interface CreateParentAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parent: Parent;
  onSuccess: () => void;
}

export function CreateParentAccountDialog({
  open,
  onOpenChange,
  parent,
  onSuccess,
}: CreateParentAccountDialogProps) {
  const [loading, setLoading] = useState(false);
  const [credentials, setCredentials] = useState<{ unique_id: string; password: string; email: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCreateAccount = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/parents/${parent.id}/create-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create account');
      }

      setCredentials(result.credentials);
      toast.success('Account created successfully');
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${field} copied to clipboard`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleDownload = () => {
    if (!credentials) return;

    const content = `Parent Login Credentials
========================

Name: ${parent.first_name} ${parent.last_name}
Email: ${credentials.email}
Unique ID: ${credentials.unique_id}
Password: ${credentials.password}

Created: ${new Date().toLocaleString()}

IMPORTANT: Please keep these credentials secure.
You can use the Unique ID or Email to log in.

Note: Please inform the parent via phone call.
`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parent-credentials-${credentials.unique_id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success('Credentials downloaded');
  };

  const handleClose = () => {
    setCredentials(null);
    setShowPassword(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Login Account</DialogTitle>
          <DialogDescription>
            Create a login account for {parent.first_name} {parent.last_name}
          </DialogDescription>
        </DialogHeader>

        {!credentials ? (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This will create login credentials for the parent. The credentials will only be shown once.
                Make sure to save them before closing this dialog.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Parent Information:</p>
              <div className="p-3 bg-muted rounded-lg space-y-1">
                <p className="font-medium">{parent.first_name} {parent.last_name}</p>
                {parent.personal_email && (
                  <p className="text-sm text-muted-foreground">Email: {parent.personal_email}</p>
                )}
                {parent.phone_primary && (
                  <p className="text-sm text-muted-foreground">Phone: {parent.phone_primary}</p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="button" onClick={handleCreateAccount} disabled={loading}>
                {loading ? 'Creating...' : 'Create Account'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert className="bg-green-50 border-green-200">
              <Check className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Account created successfully! Save these credentials now.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div>
                <Label>Login Email</Label>
                <div className="flex gap-2 mt-1">
                  <Input value={credentials.email} readOnly />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => handleCopy(credentials.email, 'Email')}
                  >
                    {copiedField === 'Email' ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div>
                <Label>Unique ID (Alternative Login)</Label>
                <div className="flex gap-2 mt-1">
                  <Input value={credentials.unique_id} readOnly />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => handleCopy(credentials.unique_id, 'Unique ID')}
                  >
                    {copiedField === 'Unique ID' ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div>
                <Label>Password</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={credentials.password}
                    readOnly
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => handleCopy(credentials.password, 'Password')}
                  >
                    {copiedField === 'Password' ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Important:</strong> These credentials will not be shown again. Please inform the parent
                via phone call or in person.
              </AlertDescription>
            </Alert>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownload}
                className="w-full sm:w-auto"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Credentials
              </Button>
              <Button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
