'use client';

import { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  BulkCreationResponse,
  GeneratedCredentials,
  STUDENT_CSV_TEMPLATE_COLUMNS,
} from '@/lib/types/account-creation';
import { CredentialsExportDialog } from './CredentialsExportDialog';
import * as XLSX from 'xlsx';

interface BulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function BulkUploadDialog({
  open,
  onOpenChange,
  onSuccess,
}: BulkUploadDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<BulkCreationResponse | null>(
    null
  );
  const [showCredentials, setShowCredentials] = useState(false);

  const downloadTemplate = () => {
    const headers = STUDENT_CSV_TEMPLATE_COLUMNS.map((col) => col.key);

    const sampleRow = STUDENT_CSV_TEMPLATE_COLUMNS.map((col) => col.example);

    const worksheetData = [headers, sampleRow];
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    worksheet['!cols'] = STUDENT_CSV_TEMPLATE_COLUMNS.map(() => ({
      width: 20,
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Student Upload Template');

    XLSX.writeFile(workbook, 'student-upload-template.xlsx');

    toast({
      title: 'Template Downloaded',
      description: 'Excel template has been downloaded successfully',
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
      if (fileExtension !== 'csv' && fileExtension !== 'xlsx' && fileExtension !== 'xls') {
        toast({
          title: 'Invalid File',
          description: 'Please upload a CSV or Excel file',
          variant: 'destructive',
        });
        return;
      }
      setFile(selectedFile);
      setUploadResult(null);
    }
  };

  const parseFile = async (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);

          const formattedData = jsonData.map((row: any, index) => {
            const parents: any[] = [];

            if (row.create_parents === 'yes' || row.create_parents === true) {
              if (row.parent_father_email && row.parent_father_first_name) {
                parents.push({
                  guardian_type: 'father',
                  first_name: row.parent_father_first_name,
                  last_name: row.parent_father_last_name || row.last_name,
                  email: row.parent_father_email,
                  phone: row.parent_father_phone,
                  relation: 'Father',
                  address_same_as_student: true,
                });
              }

              if (row.parent_mother_email && row.parent_mother_first_name) {
                parents.push({
                  guardian_type: 'mother',
                  first_name: row.parent_mother_first_name,
                  last_name: row.parent_mother_last_name || row.last_name,
                  email: row.parent_mother_email,
                  phone: row.parent_mother_phone,
                  relation: 'Mother',
                  address_same_as_student: true,
                });
              }
            }

            return {
              row_number: index + 2,
              email: row.email,
              password: row.password || '',
              first_name: row.first_name,
              middle_name: row.middle_name,
              last_name: row.last_name,
              date_of_birth: row.date_of_birth,
              gender: row.gender,
              blood_group: row.blood_group,
              category: row.category,
              nationality: row.nationality || 'Indian',
              religion: row.religion,
              address_line1: row.address_line1,
              address_line2: row.address_line2,
              city: row.city,
              state: row.state,
              country: row.country || 'India',
              pincode: row.pincode,
              phone: row.phone,
              emergency_contact_name: row.emergency_contact_name,
              emergency_contact_phone: row.emergency_contact_phone,
              emergency_contact_relation: row.emergency_contact_relation,
              create_parents: parents.length > 0,
              parents,
            };
          });

          resolve(formattedData);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsBinaryString(file);
    });
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error('You must be logged in to upload students');
      }

      const studentsData = await parseFile(file);

      if (studentsData.length === 0) {
        toast({
          title: 'Empty File',
          description: 'The file contains no data',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/bulk-create-students`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ students: studentsData }),
      });

      const result: BulkCreationResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to upload students');
      }

      setUploadResult(result);

      toast({
        title: 'Upload Complete',
        description: `Successfully created ${result.summary.successful} out of ${result.summary.total} students`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to upload students',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setUploadResult(null);
    setShowCredentials(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onOpenChange(false);
  };

  if (showCredentials && uploadResult?.all_credentials) {
    return (
      <CredentialsExportDialog
        open={open}
        onClose={() => {
          onSuccess();
          handleClose();
        }}
        credentials={uploadResult.all_credentials}
      />
    );
  }

  if (uploadResult) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Results</DialogTitle>
            <DialogDescription>
              Review the upload results and download credentials
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Total</p>
                <p className="text-3xl font-bold text-blue-900">
                  {uploadResult.summary.total}
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600 font-medium">Successful</p>
                <p className="text-3xl font-bold text-green-900">
                  {uploadResult.summary.successful}
                </p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-600 font-medium">Failed</p>
                <p className="text-3xl font-bold text-red-900">
                  {uploadResult.summary.failed}
                </p>
              </div>
            </div>

            {uploadResult.all_credentials.length > 0 && (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription>
                  <p className="font-medium text-green-900 mb-2">
                    {uploadResult.all_credentials.length} accounts created with
                    credentials
                  </p>
                  <Button
                    onClick={() => setShowCredentials(true)}
                    size="sm"
                    className="mt-2"
                  >
                    View & Download Credentials
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {uploadResult.results.filter((r) => !r.success).length > 0 && (
              <div>
                <h3 className="font-semibold mb-2 text-red-900">Failed Records:</h3>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {uploadResult.results
                    .filter((r) => !r.success)
                    .map((result, index) => (
                      <Alert key={index} variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Row {result.row_number}</strong>
                          {result.student_name && result.student_name !== 'Unknown' && (
                            <> - {result.student_name}</>
                          )}
                          {result.email && result.email !== 'Not provided' && (
                            <> ({result.email})</>
                          )}
                          : {result.error}
                        </AlertDescription>
                      </Alert>
                    ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                onClick={() => {
                  onSuccess();
                  handleClose();
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Bulk Upload Students</DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel file to create multiple student accounts at once
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <FileText className="mr-2 h-4 w-4" />
                Select CSV/Excel File
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />
              {file && (
                <p className="text-sm text-gray-600 mt-2">
                  Selected: <span className="font-medium">{file.name}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="link"
              onClick={downloadTemplate}
              className="text-sm"
            >
              <Download className="mr-2 h-4 w-4" />
              Download Template
            </Button>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> Email and password fields can be left empty for auto-generation.
              Include parent information to create parent accounts. Fields marked with * are required.
            </AlertDescription>
          </Alert>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
            {file && (
              <Button type="button" onClick={handleUpload} disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Upload
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
