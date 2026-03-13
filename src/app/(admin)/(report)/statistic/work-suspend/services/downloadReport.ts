import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Column } from '@/components/ui/table/DataTableApi';

interface ExportConfig {
    title: string;
    columns: Column[];
    data: Record<string, string | number | boolean | null | undefined>[];
    fileName: string;
}

function getLeafColumns(cols: Column[]): Column[] {
    const out: Column[] = [];
    cols.forEach((c) => {
        if (c.children?.length) out.push(...c.children);
        else out.push(c);
    });
    return out;
}

export async function exportExcel({ title, columns, data, fileName }: ExportConfig) {
    const leafCols = getLeafColumns(columns);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(title);

    // === Row 1: Title ===
    worksheet.mergeCells(1, 1, 1, leafCols.length);
    const titleCell = worksheet.getCell(1, 1);
    titleCell.value = title;
    titleCell.font = { size: 13, bold: true, color: { argb: 'FF333333' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(1).height = 28;

    // === Row 2: Column headers ===
    const colHeaderRow = 2;
    const headerRow = worksheet.getRow(colHeaderRow);
    leafCols.forEach((col, i) => {
        const cell = headerRow.getCell(i + 1);
        cell.value = String(col.label);
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF217346' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' },
        };
    });
    headerRow.height = 25;

    // === Data rows ===
    const dataStartRow = colHeaderRow + 1;
    data.forEach((row, rowIdx) => {
        const excelRow = worksheet.getRow(dataStartRow + rowIdx);
        leafCols.forEach((col, colIdx) => {
            const cell = excelRow.getCell(colIdx + 1);
            const value = row[col.id];
            cell.value = value !== undefined && value !== null ? String(value) : '';
            cell.font = { size: 10 };
            cell.alignment = {
                horizontal: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                vertical: 'middle',
                wrapText: true,
            };
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' },
            };
            if (rowIdx % 2 === 1) {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
            }
        });
    });

    // Auto width
    leafCols.forEach((col, i) => {
        const column = worksheet.getColumn(i + 1);
        let maxLen = String(col.label).length;
        data.forEach((row) => {
            const val = String(row[col.id] ?? '');
            if (val.length > maxLen) maxLen = val.length;
        });
        column.width = Math.min(Math.max(maxLen + 4, 10), 50);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
}

export async function exportPdf(printRef: React.RefObject<HTMLDivElement | null>, fileName: string) {
    if (!printRef.current) return;

    const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 297; // A4 landscape width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    const pdf = new jsPDF({
        orientation: imgHeight > 210 ? 'landscape' : 'landscape',
        unit: 'mm',
        format: 'a4',
    });

    const pageHeight = pdf.internal.pageSize.getHeight();
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
    }

    pdf.save(`${fileName}.pdf`);
}
