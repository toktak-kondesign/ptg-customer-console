import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';

dayjs.extend(buddhistEra);
dayjs.locale('th');

const stripHtml = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const getAssignItems = (row: any): any[] => {
  if (Array.isArray(row?.serviceReq_assignList) && row.serviceReq_assignList.length > 0) {
    return row.serviceReq_assignList;
  }
  if (Array.isArray(row?.serviceReqList) && row.serviceReqList.length > 0) {
    return row.serviceReqList;
  }
  return [];
};

const formatServiceContact = (row: any): string => {
  const lines = [
    row?.create_by_name ? String(row.create_by_name).trim() : '',
    row?.positions ? `ตำแหน่ง ${row.positions}` : '',
    row?.department_name ? `แผนก ${row.department_name}` : '',
    row?.user_phone ? `โทร. ${row.user_phone}` : '',
  ].filter(Boolean);

  return lines.length > 0 ? lines.join('\n') : '-';
};

const formatEquipmentInfo = (row: any): string => {
  const assignList = getAssignItems(row);
  if (assignList.length === 0) return '-';

  const items = assignList
    .map((assign: any) =>
      [assign?.xVehicleID_c, assign?.EquipDescription]
        .map((v) => (v ? String(v).trim() : ''))
        .filter(Boolean)
        .join(' | '),
    )
    .filter(Boolean);

  return items.length > 0 ? items.join('\n') : '-';
};

const formatRepairListProblems = (row: any): string => {
  const assignList = getAssignItems(row);
  if (assignList.length === 0) return '-';

  const problemNames: string[] = [];
  assignList.forEach((assign: any) => {
    if (Array.isArray(assign?.repair_list)) {
      assign.repair_list.forEach((r: any) => {
        const name = String(r?.repair_list_name || r?.text || r?.name || '').trim();
        if (name && !problemNames.includes(name)) {
          problemNames.push(name);
        }
      });
    }
  });

  return problemNames.length > 0 ? problemNames.join(', ') : '-';
};

const formatProblemDetailText = (row: any): string => {
  const assignList = getAssignItems(row);
  if (assignList.length === 0) {
    return stripHtml(row?.detail) || '-';
  }

  const details = assignList
    .map((assign: any) => stripHtml(assign?.problem_detail))
    .filter(Boolean);

  return details.length > 0 ? details.join('\n') : '-';
};

const formatResponsiblePerson = (row: any): string => {
  if (Array.isArray(row?.staff_list) && row.staff_list.length > 0) {
    const names = row.staff_list
      .map((s: any) => [s?.firstName_th, s?.lastName_th].filter(Boolean).join(' ').trim())
      .filter(Boolean)
      .join(', ');
    if (names) return names;
  }

  if (
    Array.isArray(row?.supplier_list) &&
    row.supplier_list.some((s: any) => s?.supplier_id)
  ) {
    const names = row.supplier_list
      .map((s: any) => s?.supplier_name)
      .filter(Boolean)
      .join(', ');
    if (names) return names;
  }

  return row?.action_name ? stripHtml(row.action_name) : '-';
};

const estimateRowHeight = (values: (string | number)[], colWidths: number[]): number => {
  let maxLines = 1;
  values.forEach((val, idx) => {
    const text = String(val ?? '');
    if (!text) return;
    const width = Math.max(8, (colWidths[idx] || 15) - 2);
    const lines = text.split('\n').reduce((acc, line) => {
      return acc + Math.max(1, Math.ceil(line.length / width));
    }, 0);
    if (lines > maxLines) {
      maxLines = lines;
    }
  });
  return Math.min(240, Math.max(22, maxLines * 17 + 8));
};

export const exportRepairServiceWaitingSendToExcel = async (rows: any[]) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('รายการซ่อมส่งงานช่าง', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const headers = [
    'ลำดับ',
    'เลขที่แจ้งซ่อม',
    'เลขที่ใบงาน',
    'วันที่แจ้งซ่อม',
    'ประเภทงานซ่อม',
    'ผู้ขอรับบริการ',
    'อุปกรณ์ / ทะเบียน',
    'ปัญหาที่แจ้งซ่อม',
    'รายละเอียดของปัญหาที่แจ้งซ่อม',
    'ผลการดำเนินงาน',
    'ค่าใช้จ่าย (บาท)',
    'วันที่เริ่ม',
    'เสร็จสิ้นภายในวันที่',
    'ผลการวินิจฉัย',
    'คำสั่งให้ดำเนินการซ่อม',
    'ผู้รับผิดชอบ',
    'สถานะ',
    'ระยะเวลาซ่อม',
    '% งานแล้วเสร็จ',
  ];

  const colWidths = [8, 18, 20, 20, 22, 28, 30, 36, 36, 34, 16, 20, 20, 28, 28, 26, 22, 22, 15];
  const totalCols = headers.length;

  // Title Row
  worksheet.mergeCells(1, 1, 1, totalCols);
  const titleCell = worksheet.getCell('A1');
  titleCell.value = 'รายการซ่อมส่งงานช่าง';
  titleCell.font = { name: 'TH Sarabun New', size: 16, bold: true };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  worksheet.getRow(1).height = 26;

  // Subtitle Row
  worksheet.mergeCells(2, 1, 2, totalCols);
  const subtitleCell = worksheet.getCell('A2');
  subtitleCell.value = `วันที่ส่งออก: ${dayjs().format('DD/MM/BBBB HH:mm')} น. | จำนวนทั้งหมด ${rows.length.toLocaleString()} รายการ`;
  subtitleCell.font = { name: 'TH Sarabun New', size: 12, italic: true, color: { argb: 'FF555555' } };
  subtitleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  worksheet.getRow(2).height = 20;

  // Blank Row
  worksheet.addRow([]);

  // Header Row
  const headerRow = worksheet.addRow(headers);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'TH Sarabun New', size: 13, bold: true, color: { argb: 'FF1F2937' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE5E7EB' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF9CA3AF' } },
      left: { style: 'thin', color: { argb: 'FF9CA3AF' } },
      bottom: { style: 'thin', color: { argb: 'FF9CA3AF' } },
      right: { style: 'thin', color: { argb: 'FF9CA3AF' } },
    };
  });

  // Data Rows
  rows.forEach((item, index) => {
    const rawExpenses = item?.expenses;
    const hasNumericExpenses =
      rawExpenses !== null &&
      rawExpenses !== undefined &&
      String(rawExpenses).trim() !== '' &&
      !isNaN(Number(rawExpenses));

    const finishOrEstimate = item?.finish_date || item?.estimate_date || '';
    const { label: elapsedLabel, isOverdue } = calculateElapsedTimeWithOverdue(item as any);
    const durationText = elapsedLabel
      ? `${elapsedLabel}${isOverdue ? ' (เกินเวลา)' : ''}`
      : '-';

    const rowValues: (string | number)[] = [
      index + 1,
      item?.ticket_no || '-',
      item?.ticket_no_assign || '-',
      item?.create_date ? `${item.create_date} น.` : '-',
      item?.repair_type_name || '-',
      formatServiceContact(item),
      formatEquipmentInfo(item),
      formatRepairListProblems(item),
      formatProblemDetailText(item),
      stripHtml(item?.solution_detail) || '-',
      hasNumericExpenses ? Number(rawExpenses) : '-',
      item?.assigned_date ? `${item.assigned_date} น.` : '-',
      finishOrEstimate ? `${finishOrEstimate} น.` : '-',
      stripHtml(item?.diagnosis) || '-',
      stripHtml(item?.carry_out_repairs) || '-',
      formatResponsiblePerson(item),
      item?.status || '-',
      durationText,
      item?.status === 'ดำเนินการเสร็จแล้ว' ? '100%' : '0%',
    ];

    const dataRow = worksheet.addRow(rowValues);
    dataRow.height = estimateRowHeight(rowValues, colWidths);
    dataRow.eachCell((cell, colNumber) => {
      cell.font = { name: 'TH Sarabun New', size: 12 };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      };

      if (colNumber === 1 || colNumber === 17 || colNumber === 19) {
        cell.alignment = { vertical: 'top', horizontal: 'center', wrapText: true };
      } else if (colNumber === 11) {
        cell.alignment = { vertical: 'top', horizontal: 'right', wrapText: true };
        if (hasNumericExpenses) {
          cell.numFmt = '#,##0.00';
        }
      } else {
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      }
    });
  });

  // Set column widths
  colWidths.forEach((width, idx) => {
    worksheet.getColumn(idx + 1).width = width;
  });

  // Write and download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
  });
  const timestamp = dayjs().format('DDMMBBBB_HHmmss');
  saveAs(blob, `รายการซ่อมส่งงานช่าง_${timestamp}.xlsx`);
};
