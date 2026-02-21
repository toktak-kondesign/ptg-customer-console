import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

dayjs.extend(buddhistEra);
dayjs.locale('th');

interface ExportData {
  checksheetName: string;
  frequencyName: string;
  monthYearLabel: string;
  checkpointNames: string[];
  rows: Array<{
    licensePlate: string;
    driverName: string;
    results: string[];
  }>;
}

export const exportToExcel = async (data: ExportData) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Report');

  const totalCols = 2 + data.checkpointNames.length;

  // 1. Add Report Header Info
  worksheet.mergeCells(1, 1, 1, totalCols);
  const titleCell = worksheet.getCell('A1');
  titleCell.value = `Check Sheet : ${data.checksheetName}`;
  titleCell.font = { size: 14, bold: true };

  worksheet.mergeCells(2, 1, 2, totalCols);
  const freqCell = worksheet.getCell('A2');
  freqCell.value = `ความถี่ : ${data.frequencyName}`;
  freqCell.font = { size: 11, bold: true };

  worksheet.mergeCells(3, 1, 3, totalCols);
  const dateCell = worksheet.getCell('A3');
  dateCell.value = `ประจำเดือน : ${data.monthYearLabel}`;
  dateCell.font = { size: 11, bold: true };

  worksheet.addRow([]); // Blank row

  // 2. Define Table Headers
  // Add both header rows first to avoid row skipping during merge
  const headerRow1 = worksheet.addRow(['ทะเบียนรถ', 'พขร.', 'ผลการตรวจสอบ']);
  const headerRow2 = worksheet.addRow(['', '', ...data.checkpointNames]);

  // Set Row Heights
  headerRow1.height = 25;
  headerRow2.height = 45; // Taller for wrapped checkpoint names

  // Perform Merges
  worksheet.mergeCells(`A${headerRow1.number}:A${headerRow2.number}`);
  worksheet.mergeCells(`B${headerRow1.number}:B${headerRow2.number}`);
  
  if (data.checkpointNames.length > 0) {
    const startCol = 3; // 'C'
    const endCol = startCol + data.checkpointNames.length - 1;
    worksheet.mergeCells(headerRow1.number, startCol, headerRow1.number, endCol);
  }

  // Style Headers
  [headerRow1, headerRow2].forEach((row, index) => {
    row.eachCell((cell, colNumber) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF2F2F2' }
      };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      
      // Alignment: 
      // 1. Row 1 (index 0) is always Centered-Middle
      // 2. Col 1 & 2 (merged) are always Centered-Middle
      // 3. Row 2 Checkpoints (index 1, col > 2) are Top-Left
      if (index === 0 || colNumber <= 2) {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      } else {
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      }
      
      cell.font = { bold: true };
    });
  });

  // 3. Add Data Rows
  data.rows.forEach(item => {
    const rowData = [item.licensePlate, item.driverName, ...item.results];
    const row = worksheet.addRow(rowData);
    row.eachCell((cell, colNumber) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      
      // Alignment: Left-Top for side columns, Center-Top for results (col 3 onwards)
      if (colNumber <= 2) {
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      } else {
        cell.alignment = { vertical: 'top', horizontal: 'center' };
      }
    });
  });

  // 4. Set Column Widths
  worksheet.getColumn(1).width = 18; // ทะเบียนรถ
  worksheet.getColumn(2).width = 22; // พขร.
  for (let i = 3; i <= data.checkpointNames.length + 2; i++) {
    worksheet.getColumn(i).width = 15;
  }

  // 5. Add Footer (Print Date/Time)
  worksheet.addRow([]); // Blank row
  const footerRow = worksheet.addRow([dayjs().format('DD/MM/BBBB HH:mm:ss')]);
  footerRow.getCell(1).font = { italic: true, size: 10 };

  // 6. Export File
  const buffer = await workbook.xlsx.writeBuffer();
  const fileType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
  const EXCEL_EXTENSION = '.xlsx';
  const blob = new Blob([buffer], { type: fileType });
  
  const timestamp = dayjs().format('DDMMBBBB_HHmmss');
  const fileName = `ผลการตรวจเช็คเดือนละครั้ง-ปีครั้ง_${timestamp}`;
  saveAs(blob, fileName + EXCEL_EXTENSION);
};
