import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Column } from '@/components/ui/table/DataTableApi';

interface FilterInfoItem {
    label: string;
    value: string;
}

interface ExportConfig {
    title: string;
    columns: Column[];
    data: Record<string, string | number | boolean | null | undefined>[];
    fileName: string;
    filterInfo?: FilterInfoItem[];
    groupByField?: string;
}

function getLeafColumns(cols: Column[]): Column[] {
    const out: Column[] = [];
    cols.forEach((c) => {
        if (c.children?.length) out.push(...c.children);
        else out.push(c);
    });
    return out;
}

function applyBorder(cell: ExcelJS.Cell) {
    cell.border = {
        top: { style: 'thin' }, bottom: { style: 'thin' },
        left: { style: 'thin' }, right: { style: 'thin' },
    };
}

export async function exportExcel({ title, columns, data, fileName, filterInfo, groupByField }: ExportConfig) {
    const leafCols = getLeafColumns(columns);
    const totalCols = leafCols.length;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(title);

    let currentRow = 1;

    // === Title row ===
    worksheet.mergeCells(currentRow, 1, currentRow, totalCols);
    const titleCell = worksheet.getCell(currentRow, 1);
    titleCell.value = title;
    titleCell.font = { size: 13, bold: true, color: { argb: 'FF333333' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(currentRow).height = 28;
    currentRow++;

    // === Filter info rows ===
    if (filterInfo && filterInfo.length > 0) {
        filterInfo.forEach(({ label, value }) => {
            const labelColSpan = Math.min(3, totalCols);
            worksheet.mergeCells(currentRow, 1, currentRow, labelColSpan);
            const labelCell = worksheet.getCell(currentRow, 1);
            labelCell.value = label;
            labelCell.font = { bold: true, size: 10, color: { argb: 'FF166534' } };
            labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
            labelCell.alignment = { horizontal: 'right', vertical: 'middle' };

            if (totalCols > labelColSpan) {
                worksheet.mergeCells(currentRow, labelColSpan + 1, currentRow, totalCols);
            }
            const valueCell = worksheet.getCell(currentRow, labelColSpan + 1);
            valueCell.value = value;
            valueCell.font = { size: 10, color: { argb: 'FF1E3A5F' } };
            valueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
            valueCell.alignment = { horizontal: 'left', vertical: 'middle' };

            worksheet.getRow(currentRow).height = 20;
            currentRow++;
        });
        // Spacer row after filter info
        worksheet.getRow(currentRow).height = 4;
        currentRow++;
    }

    // === Column headers row ===
    const headerRow = worksheet.getRow(currentRow);
    leafCols.forEach((col, i) => {
        const cell = headerRow.getCell(i + 1);
        cell.value = String(col.label);
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF217346' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        applyBorder(cell);
    });
    headerRow.height = 25;
    currentRow++;

    // === Data rows ===
    if (groupByField) {
        // Group data preserving insertion order
        const groups = new Map<string, Record<string, string | number | boolean | null | undefined>[]>();
        data.forEach((row) => {
            const key = String(row[groupByField] ?? 'ไม่ระบุ');
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(row);
        });

        let globalRowIdx = 0;
        groups.forEach((rows, groupName) => {
            // Group header row
            worksheet.mergeCells(currentRow, 1, currentRow, totalCols);
            const groupCell = worksheet.getCell(currentRow, 1);
            groupCell.value = `${groupName}   (${rows.length} รายการ)`;
            groupCell.font = { bold: true, size: 10, color: { argb: 'FF7C2D12' } };
            groupCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFED7AA' } };
            groupCell.alignment = { horizontal: 'left', vertical: 'middle' };
            applyBorder(groupCell);
            worksheet.getRow(currentRow).height = 22;
            currentRow++;

            // Rows within this group
            rows.forEach((row, rowIdx) => {
                const excelRow = worksheet.getRow(currentRow);
                const isEven = globalRowIdx % 2 === 1;
                leafCols.forEach((col, colIdx) => {
                    const cell = excelRow.getCell(colIdx + 1);
                    if (col.id === 'id') {
                        cell.value = String(rowIdx + 1);
                    } else {
                        const value = row[col.id];
                        cell.value = value !== undefined && value !== null ? String(value) : '';
                    }
                    cell.font = { size: 10 };
                    cell.alignment = {
                        horizontal: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                        vertical: 'middle',
                        wrapText: true,
                    };
                    applyBorder(cell);
                    if (isEven) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
                    }
                });
                globalRowIdx++;
                currentRow++;
            });
        });
    } else {
        data.forEach((row, rowIdx) => {
            const excelRow = worksheet.getRow(currentRow);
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
                applyBorder(cell);
                if (rowIdx % 2 === 1) {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
                }
            });
            currentRow++;
        });
    }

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
