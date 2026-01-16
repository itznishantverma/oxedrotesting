'use client';

import { useState } from 'react';
import { Copy, Download, Check, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { TeacherCredentials } from '@/lib/types/teachers';

interface TeacherCredentialsDialogProps {
  open: boolean;
  onClose: () => void;
  credentials: TeacherCredentials[];
}

export function TeacherCredentialsDialog({
  open,
  onClose,
  credentials,
}: TeacherCredentialsDialogProps) {
  const { toast } = useToast();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyToClipboard = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
      toast({
        title: 'Copied',
        description: 'Credentials copied to clipboard',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy to clipboard',
        variant: 'destructive',
      });
    }
  };

  const downloadAsText = () => {
    const content = credentials
      .map((cred) =>
        `Teacher: ${cred.name}
Employee ID: ${cred.employee_id}
Unique ID: ${cred.unique_id}
Email: ${cred.email}
Password: ${cred.password}
Created: ${new Date(cred.created_at).toLocaleDateString()}
-------------------------------------------`
      )
      .join('\n\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teacher-credentials-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: 'Downloaded',
      description: 'Credentials file downloaded successfully',
    });
  };

  const getCredentialText = (cred: TeacherCredentials) => {
    return `Name: ${cred.name}\nEmployee ID: ${cred.employee_id}\nEmail: ${cred.email}\nPassword: ${cred.password}`;
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Teacher Created Successfully</DialogTitle>
          <DialogDescription>
            Save these credentials securely. The password will not be shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {credentials.map((cred, index) => (
            <Card key={index}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{cred.name}</CardTitle>
                  <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                    Teacher
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Employee ID</p>
                    <p className="font-mono font-medium">{cred.employee_id}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Unique ID</p>
                    <p className="font-mono font-medium">{cred.unique_id}</p>
                  </div>
                </div>

                <div className="p-3 bg-muted rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Login Email</p>
                      <p className="font-mono text-sm">{cred.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Password</p>
                      <p className="font-mono text-sm font-medium">{cred.password}</p>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => copyToClipboard(getCredentialText(cred), index)}
                >
                  {copiedIndex === index ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" />
                      Copy Credentials
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={downloadAsText} className="flex-1">
            <FileText className="mr-2 h-4 w-4" />
            Download as Text
          </Button>
          <Button onClick={onClose} className="flex-1">
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
