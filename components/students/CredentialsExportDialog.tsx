'use client';

import { Download, FileText, Printer, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { GeneratedCredentials } from '@/lib/types/account-creation';
import {
  downloadCSV,
  downloadExcel,
  downloadPDF,
  printCredentials,
} from '@/lib/utils/credentials-export';

interface CredentialsExportDialogProps {
  open: boolean;
  onClose: () => void;
  credentials: GeneratedCredentials[];
}

export function CredentialsExportDialog({
  open,
  onClose,
  credentials,
}: CredentialsExportDialogProps) {
  const studentCredentials = credentials.filter((c) => c.account_type === 'student');
  const parentCredentials = credentials.filter((c) => c.account_type === 'parent');

  const handleDownloadCSV = () => {
    downloadCSV(credentials, `credentials-${Date.now()}.csv`);
  };

  const handleDownloadExcel = () => {
    downloadExcel(credentials, `credentials-${Date.now()}.xlsx`);
  };

  const handleDownloadPDF = () => {
    downloadPDF(credentials, `credentials-${Date.now()}.pdf`, 'TIME Institute');
  };

  const handlePrint = () => {
    printCredentials(credentials, 'TIME Institute');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Accounts Created Successfully</DialogTitle>
          <DialogDescription>
            Save these credentials securely. Passwords will not be shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> These credentials are shown only once.
              Please download or print them before closing this window.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            {studentCredentials.map((student, index) => (
              <div
                key={index}
                className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg text-blue-900">
                    {student.name}
                  </h3>
                  <Badge className="bg-blue-600">Student</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600">Email</p>
                    <p className="font-medium">{student.email}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Password</p>
                    <p className="font-mono font-bold text-blue-900">
                      {student.password}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Unique ID</p>
                    <p className="font-medium">{student.unique_id}</p>
                  </div>
                  {student.admission_number && (
                    <div>
                      <p className="text-gray-600">Admission Number</p>
                      <p className="font-medium">{student.admission_number}</p>
                    </div>
                  )}
                  {student.enrollment_number && (
                    <div>
                      <p className="text-gray-600">Enrollment Number</p>
                      <p className="font-medium">{student.enrollment_number}</p>
                    </div>
                  )}
                  {student.class_name && (
                    <div>
                      <p className="text-gray-600">Class</p>
                      <p className="font-medium">
                        {student.class_name} {student.section_name || ''}
                      </p>
                    </div>
                  )}
                  {student.roll_number && (
                    <div>
                      <p className="text-gray-600">Roll Number</p>
                      <p className="font-medium">{student.roll_number}</p>
                    </div>
                  )}
                </div>

                {parentCredentials.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-blue-300">
                    <p className="font-semibold text-sm text-blue-900 mb-3">
                      Parent Accounts:
                    </p>
                    {parentCredentials.map((parent, pIndex) => (
                      <div
                        key={pIndex}
                        className="bg-white rounded p-3 mb-2 last:mb-0"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium text-sm">{parent.name}</p>
                          <Badge variant="outline" className="text-xs">
                            {parent.relation_to_student}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="text-gray-500">Email</p>
                            <p className="font-medium">{parent.email}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Password</p>
                            <p className="font-mono font-bold">
                              {parent.password}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Unique ID</p>
                            <p className="font-medium">{parent.unique_id}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700">
              Export credentials in your preferred format:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={handleDownloadCSV}
                variant="outline"
                className="w-full"
              >
                <FileText className="mr-2 h-4 w-4" />
                Download CSV
              </Button>
              <Button
                onClick={handleDownloadExcel}
                variant="outline"
                className="w-full"
              >
                <FileText className="mr-2 h-4 w-4" />
                Download Excel
              </Button>
              <Button
                onClick={handleDownloadPDF}
                variant="outline"
                className="w-full"
              >
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
                className="w-full"
              >
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
