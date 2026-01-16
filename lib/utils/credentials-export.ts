import { GeneratedCredentials } from '@/lib/types/account-creation';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

export function exportToCSV(credentials: GeneratedCredentials[]): string {
  const headers = [
    'Account Type',
    'Name',
    'Email',
    'Password',
    'Unique ID',
    'Admission Number',
    'Enrollment Number',
    'Class',
    'Section',
    'Roll Number',
    'Relation to Student',
  ];

  const rows = credentials.map((cred) => [
    cred.account_type,
    cred.name,
    cred.email,
    cred.password,
    cred.unique_id,
    cred.admission_number || '',
    cred.enrollment_number || '',
    cred.class_name || '',
    cred.section_name || '',
    cred.roll_number?.toString() || '',
    cred.relation_to_student || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  return csvContent;
}

export function downloadCSV(
  credentials: GeneratedCredentials[],
  filename: string = 'student-credentials.csv'
) {
  const csvContent = exportToCSV(credentials);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcel(credentials: GeneratedCredentials[]): Uint8Array {
  const worksheetData = [
    [
      'Account Type',
      'Name',
      'Email',
      'Password',
      'Unique ID',
      'Admission Number',
      'Enrollment Number',
      'Class',
      'Section',
      'Roll Number',
      'Relation to Student',
    ],
    ...credentials.map((cred) => [
      cred.account_type.toUpperCase(),
      cred.name,
      cred.email,
      cred.password,
      cred.unique_id,
      cred.admission_number || '',
      cred.enrollment_number || '',
      cred.class_name || '',
      cred.section_name || '',
      cred.roll_number?.toString() || '',
      cred.relation_to_student || '',
    ]),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  worksheet['!cols'] = [
    { width: 15 },
    { width: 25 },
    { width: 30 },
    { width: 15 },
    { width: 15 },
    { width: 20 },
    { width: 20 },
    { width: 15 },
    { width: 15 },
    { width: 12 },
    { width: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Credentials');

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(excelBuffer);
}

export function downloadExcel(
  credentials: GeneratedCredentials[],
  filename: string = 'student-credentials.xlsx'
) {
  const excelBuffer = exportToExcel(credentials);
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPDF(
  credentials: GeneratedCredentials[],
  institutionName: string = 'TIME Institute'
): Uint8Array {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;
  let yPosition = margin;

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(institutionName, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 8;

  doc.setFontSize(14);
  doc.text('Student & Parent Login Credentials', pageWidth / 2, yPosition, {
    align: 'center',
  });
  yPosition += 10;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.text('CONFIDENTIAL - Please keep this information secure', pageWidth / 2, yPosition, {
    align: 'center',
  });
  yPosition += 15;

  const studentCredentials = credentials.filter((c) => c.account_type === 'student');
  const parentCredentials = credentials.filter((c) => c.account_type === 'parent');

  studentCredentials.forEach((cred, index) => {
    if (yPosition > pageHeight - 70) {
      doc.addPage();
      yPosition = margin;
    }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Student ${index + 1}: ${cred.name}`, margin, yPosition);
    yPosition += 7;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    const studentDetails = [
      `Email: ${cred.email}`,
      `Password: ${cred.password}`,
      `Unique ID: ${cred.unique_id}`,
      `Admission Number: ${cred.admission_number || 'N/A'}`,
      `Enrollment Number: ${cred.enrollment_number || 'N/A'}`,
      cred.class_name ? `Class: ${cred.class_name} ${cred.section_name || ''}` : null,
      cred.roll_number ? `Roll Number: ${cred.roll_number}` : null,
    ].filter(Boolean) as string[];

    studentDetails.forEach((detail) => {
      doc.text(detail, margin + 5, yPosition);
      yPosition += 6;
    });

    const relatedParents = parentCredentials.filter((parent) => {
      const parentIndex = credentials.indexOf(parent);
      const studentIndex = credentials.indexOf(cred);
      return parentIndex > studentIndex && parentIndex < studentIndex + 3;
    });

    if (relatedParents.length > 0) {
      yPosition += 3;
      doc.setFont('helvetica', 'bold');
      doc.text('Parent Accounts:', margin + 5, yPosition);
      yPosition += 6;
      doc.setFont('helvetica', 'normal');

      relatedParents.forEach((parent) => {
        if (yPosition > pageHeight - 40) {
          doc.addPage();
          yPosition = margin;
        }

        doc.text(`${parent.relation_to_student || 'Guardian'}: ${parent.name}`, margin + 10, yPosition);
        yPosition += 6;
        doc.text(`Email: ${parent.email}`, margin + 10, yPosition);
        yPosition += 6;
        doc.text(`Password: ${parent.password}`, margin + 10, yPosition);
        yPosition += 6;
        doc.text(`Unique ID: ${parent.unique_id}`, margin + 10, yPosition);
        yPosition += 8;
      });
    }

    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;
  });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  const footer = `Generated on ${new Date().toLocaleString()}`;
  doc.text(footer, pageWidth / 2, pageHeight - 10, { align: 'center' });

  return doc.output('arraybuffer') as Uint8Array;
}

export function downloadPDF(
  credentials: GeneratedCredentials[],
  filename: string = 'student-credentials.pdf',
  institutionName?: string
) {
  const pdfBuffer = exportToPDF(credentials, institutionName);
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printCredentials(credentials: GeneratedCredentials[], institutionName: string = 'TIME Institute') {
  const printWindow = window.open('', '', 'width=800,height=600');
  if (!printWindow) return;

  const studentCredentials = credentials.filter((c) => c.account_type === 'student');
  const parentCredentials = credentials.filter((c) => c.account_type === 'parent');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Student & Parent Credentials</title>
      <style>
        @page {
          margin: 1cm;
        }
        body {
          font-family: Arial, sans-serif;
          padding: 20px;
          line-height: 1.6;
        }
        h1 {
          text-align: center;
          color: #333;
          margin-bottom: 10px;
          font-size: 24px;
        }
        h2 {
          text-align: center;
          color: #666;
          margin-bottom: 5px;
          font-size: 18px;
        }
        .confidential {
          text-align: center;
          color: #999;
          font-style: italic;
          margin-bottom: 30px;
          font-size: 12px;
        }
        .student-block {
          border: 2px solid #333;
          border-radius: 8px;
          padding: 15px;
          margin-bottom: 25px;
          page-break-inside: avoid;
        }
        .student-header {
          font-size: 16px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
          padding-bottom: 5px;
          border-bottom: 1px solid #e5e7eb;
        }
        .credential-item {
          margin: 8px 0;
          padding-left: 10px;
        }
        .label {
          font-weight: 600;
          color: #4b5563;
          display: inline-block;
          min-width: 150px;
        }
        .value {
          color: #111827;
        }
        .parent-section {
          margin-top: 15px;
          padding: 10px;
          background-color: #f9fafb;
          border-radius: 5px;
        }
        .parent-header {
          font-weight: bold;
          color: #059669;
          margin-bottom: 8px;
        }
        .parent-credential {
          margin-left: 15px;
          margin-bottom: 8px;
        }
        .footer {
          text-align: center;
          margin-top: 30px;
          padding-top: 10px;
          border-top: 1px solid #e5e7eb;
          color: #6b7280;
          font-size: 11px;
        }
        @media print {
          button {
            display: none;
          }
          .student-block {
            page-break-inside: avoid;
          }
        }
        .print-btn {
          background-color: #2563eb;
          color: white;
          padding: 10px 20px;
          border: none;
          cursor: pointer;
          font-size: 16px;
          border-radius: 5px;
          margin: 0 auto 20px;
          display: block;
        }
        .print-btn:hover {
          background-color: #1d4ed8;
        }
      </style>
    </head>
    <body>
      <button class="print-btn" onclick="window.print()">Print</button>
      <h1>${institutionName}</h1>
      <h2>Student & Parent Login Credentials</h2>
      <div class="confidential">CONFIDENTIAL - Please keep this information secure</div>

      ${studentCredentials.map((student, index) => {
        const relatedParents = parentCredentials.slice(index * 2, (index + 1) * 2);
        return `
          <div class="student-block">
            <div class="student-header">Student ${index + 1}: ${student.name}</div>

            <div class="credential-item">
              <span class="label">Email:</span>
              <span class="value">${student.email}</span>
            </div>
            <div class="credential-item">
              <span class="label">Password:</span>
              <span class="value">${student.password}</span>
            </div>
            <div class="credential-item">
              <span class="label">Unique ID:</span>
              <span class="value">${student.unique_id}</span>
            </div>
            <div class="credential-item">
              <span class="label">Admission Number:</span>
              <span class="value">${student.admission_number || 'N/A'}</span>
            </div>
            ${student.enrollment_number ? `
            <div class="credential-item">
              <span class="label">Enrollment Number:</span>
              <span class="value">${student.enrollment_number}</span>
            </div>` : ''}
            ${student.class_name ? `
            <div class="credential-item">
              <span class="label">Class:</span>
              <span class="value">${student.class_name} ${student.section_name || ''}</span>
            </div>` : ''}
            ${student.roll_number ? `
            <div class="credential-item">
              <span class="label">Roll Number:</span>
              <span class="value">${student.roll_number}</span>
            </div>` : ''}

            ${relatedParents.length > 0 ? `
            <div class="parent-section">
              <div class="parent-header">Parent Accounts:</div>
              ${relatedParents.map(parent => `
                <div class="parent-credential">
                  <div class="credential-item">
                    <span class="label">${parent.relation_to_student || 'Guardian'}:</span>
                    <span class="value">${parent.name}</span>
                  </div>
                  <div class="credential-item">
                    <span class="label">Email:</span>
                    <span class="value">${parent.email}</span>
                  </div>
                  <div class="credential-item">
                    <span class="label">Password:</span>
                    <span class="value">${parent.password}</span>
                  </div>
                  <div class="credential-item">
                    <span class="label">Unique ID:</span>
                    <span class="value">${parent.unique_id}</span>
                  </div>
                </div>
              `).join('')}
            </div>` : ''}
          </div>
        `;
      }).join('')}

      <div class="footer">
        Generated on ${new Date().toLocaleString()} | Please distribute securely
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
