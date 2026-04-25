'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { formatNumThousand } from '@/utils/numberUtils';

export type EvaluationDataYearly = {
    id: number;
    registration: string;
    number: string;
    name: string;
    operationSet: string;
    totalScore: number;
    averageScore: number;
    totalCount: number;
    assessmentCount?: number;
    workingDays: number;
    dailyScores: number[];
};

export type EvaluationSectionYearly = {
    title: string;
    vehicles: EvaluationDataYearly[];
};

export type EvaluationMetaYearly = {
    year?: string; // format: "2025"
    reportFormat?: string;
};

function downloadBlob(buffer: ArrayBuffer, filename: string) {
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
}

// helper: ชื่อปีแบบไทย + ปี พ.ศ.
const formatThaiYear = (year: string): string => {
    if (!year) {
        const now = new Date();
        const currentY = now.getFullYear();
        return `ปี ${currentY + 543}`;
    }

    const yStr = year.split('-')[0] || year;
    const y = Number(yStr);
    if (isNaN(y)) {
        const now = new Date();
        const currentY = now.getFullYear();
        return `ปี ${currentY + 543}`;
    }
    return `ปี ${y + 543}`;
};

export async function downloadEvaluationScoreReportYearly(
    sections: EvaluationSectionYearly[],
    meta: EvaluationMetaYearly,
    userInfo?: { name?: string }
): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('รายงานคะแนนประเมินรายปี');

    const reportFormat = meta.reportFormat || 'performance';

    // ล็อค 3 แถวแรก (header rows)
    ws.views = [{
        state: 'frozen',
        ySplit: 3
    }];

    const yearLabel = formatThaiYear(meta.year || '');
    const monthCount = 12; // 12 เดือน

    // สร้างคอลัมน์สำหรับการอ้างอิง
    const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN', 'BO', 'BP', 'BQ', 'BR', 'BS', 'BT', 'BU', 'BV', 'BW', 'BX', 'BY', 'BZ'];

    // กำหนดความกว้างคอลัมน์
    const columnWidths: { key: string; width: number }[] = [];
    columnWidths.push({ key: 'A', width: 8 }); // ลำดับ
    columnWidths.push({ key: 'B', width: 30 }); // ชื่อ-นามสกุล

    let currentMonthColIndex = 2; // เริ่มที่ C

    if (reportFormat === 'satisfaction') {
        columnWidths.push({ key: 'C', width: 15 }); // จำนวนใบแจ้งซ่อม
        columnWidths.push({ key: 'D', width: 15 }); // จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว
        currentMonthColIndex = 4; // เริ่มเดือนที่ E
    } else if (reportFormat !== 'tickets' && reportFormat !== 'performance') {
        columnWidths.push({ key: 'C', width: 15 }); // จำนวนใบแจ้งซ่อม
        currentMonthColIndex = 3; // เริ่มเดือนที่ D
    }

    // คอลัมน์เดือน (12 เดือน)
    for (let i = 0; i < monthCount; i++) {
        columnWidths.push({ key: allColumns[currentMonthColIndex + i], width: 8 });
    }

    // คอลัมน์สรุป
    const totalColIdx = currentMonthColIndex + monthCount; 
    const averageColIdx = totalColIdx + 1; 
    const remarkColIdx = averageColIdx + 1; 

    columnWidths.push({ key: allColumns[totalColIdx], width: 15 }); // รวม
    columnWidths.push({ key: allColumns[averageColIdx], width: 15 }); // เฉลี่ย
    columnWidths.push({ key: allColumns[remarkColIdx], width: 20 }); // หมายเหตุ

    ws.columns = columnWidths;

    const lastColumn = allColumns[remarkColIdx];
    const totalScoreCol = allColumns[totalColIdx];
    const avgScoreCol = allColumns[averageColIdx];
    const remarkCol = allColumns[remarkColIdx];

    // ===== หัวรายงาน =====
    ws.mergeCells(`A1:${lastColumn}1`);
    const title = ws.getCell('A1');
    const getExcelTitle = (format: string = 'performance') => {
        switch (format) {
            case 'satisfaction': return 'รายงานคะแนนความพึงพอใจเฉลี่ย (ดาว) ประจำปี';
            case 'tickets': return 'รายงานจำนวนใบแจ้งซ่อม ประจำปี';
            default: return 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำปี (FM-MT-17)';
        }
    };
    title.value = getExcelTitle(reportFormat);
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    // สไตล์พื้นฐานสำหรับ Header
    const headerStyle = {
        font: { bold: true },
        alignment: { horizontal: 'center' as const, vertical: 'middle' as const },
        fill: {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: 'FFDCE7F3' }
        },
        border: {
            top: { style: 'thin' as const, color: { argb: 'FF000000' } },
            left: { style: 'thin' as const, color: { argb: 'FF000000' } },
            bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
            right: { style: 'thin' as const, color: { argb: 'FF000000' } }
        }
    };

    // Header หลัก
    ws.mergeCells('A2:A3');
    ws.getCell('A2').value = 'ลำดับ';
    Object.assign(ws.getCell('A2'), headerStyle);

    ws.mergeCells('B2:B3');
    ws.getCell('B2').value = 'ชื่อ-นามสกุล';
    Object.assign(ws.getCell('B2'), headerStyle);

    if (reportFormat === 'satisfaction') {
        ws.mergeCells('C2:C3');
        ws.getCell('C2').value = 'จำนวนใบแจ้งซ่อม';
        Object.assign(ws.getCell('C2'), headerStyle);

        ws.mergeCells('D2:D3');
        ws.getCell('D2').value = 'จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว';
        Object.assign(ws.getCell('D2'), headerStyle);
    } else if (currentMonthColIndex === 3) {
        ws.mergeCells('C2:C3');
        ws.getCell('C2').value = 'จำนวนใบแจ้งซ่อม';
        Object.assign(ws.getCell('C2'), headerStyle);
    }

    // ปี
    const yearStartCol = allColumns[currentMonthColIndex];
    const yearEndCol = allColumns[currentMonthColIndex + monthCount - 1];
    ws.mergeCells(`${yearStartCol}2:${yearEndCol}2`);
    ws.getCell(`${yearStartCol}2`).value = yearLabel;
    Object.assign(ws.getCell(`${yearStartCol}2`), headerStyle);

    // รายชื่อเดือน
    const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    for (let i = 0; i < monthCount; i++) {
        const col = allColumns[currentMonthColIndex + i];
        ws.getCell(`${col}3`).value = monthNames[i];
        Object.assign(ws.getCell(`${col}3`), headerStyle);
        ws.getCell(`${col}3`).font = { bold: true, size: 10 };
    }

    // รวม
    ws.mergeCells(`${totalScoreCol}2:${totalScoreCol}3`);
    ws.getCell(`${totalScoreCol}2`).value = 'รวม';
    Object.assign(ws.getCell(`${totalScoreCol}2`), headerStyle);

    // เฉลี่ย
    ws.mergeCells(`${avgScoreCol}2:${avgScoreCol}3`);
    ws.getCell(`${avgScoreCol}2`).value = 'ค่าเฉลี่ย';
    Object.assign(ws.getCell(`${avgScoreCol}2`), headerStyle);

    // หมายเหตุ
    ws.mergeCells(`${remarkCol}2:${remarkCol}3`);
    ws.getCell(`${remarkCol}2`).value = 'หมายเหตุ';
    Object.assign(ws.getCell(`${remarkCol}2`), headerStyle);

    ws.getRow(2).height = 20;
    ws.getRow(3).height = 20;

    // ===== ข้อมูลแต่ละ section =====
    let currentRow = 4;

    const cellBorderStyle = {
        top: { style: 'thin' as const, color: { argb: 'FF000000' } },
        left: { style: 'thin' as const, color: { argb: 'FF000000' } },
        bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
        right: { style: 'thin' as const, color: { argb: 'FF000000' } }
    };

    sections.forEach((section) => {
        // Section title
        ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
        const sectionCell = ws.getCell(`A${currentRow}`);
        sectionCell.value = section.title;
        sectionCell.font = { bold: true };
        sectionCell.alignment = { horizontal: 'left', vertical: 'middle' };
        sectionCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        sectionCell.border = cellBorderStyle;
        ws.getRow(currentRow).height = 20;
        currentRow++;

        // ข้อมูลแต่ละพนักงาน
        section.vehicles.forEach((vehicle, vehicleIndex) => {
            const row = currentRow;

            ws.getCell(`A${row}`).value = vehicleIndex + 1;
            ws.getCell(`A${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`A${row}`).border = cellBorderStyle;

            ws.getCell(`B${row}`).value = vehicle.name;
            ws.getCell(`B${row}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`B${row}`).border = cellBorderStyle;

            // คอลัมน์จำนวนงาน
            if (reportFormat === 'satisfaction') {
                ws.getCell(`C${row}`).value = vehicle.totalCount || 0;
                ws.getCell(`C${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`C${row}`).border = cellBorderStyle;

                ws.getCell(`D${row}`).value = vehicle.assessmentCount || 0;
                ws.getCell(`D${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`D${row}`).border = cellBorderStyle;
            } else if (currentMonthColIndex === 3) {
                ws.getCell(`C${row}`).value = vehicle.totalCount || 0;
                ws.getCell(`C${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`C${row}`).border = cellBorderStyle;
            }

            // คะแนนรายเดือน
            vehicle.dailyScores.forEach((score, monthIndex) => {
                const col = allColumns[currentMonthColIndex + monthIndex];
                const cell = ws.getCell(`${col}${row}`);

                if (score === 0) {
                    cell.value = '-';
                } else {
                    if (reportFormat === 'satisfaction' || reportFormat === 'tickets') {
                        cell.value = Math.round(score);
                    } else {
                        cell.value = Number(score.toFixed(2));
                    }
                }
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = cellBorderStyle;
            });

            // รวม
            const valTotal = (reportFormat === 'satisfaction' || reportFormat === 'tickets') ? Math.round(vehicle.totalScore) : Number(vehicle.totalScore.toFixed(2));
            ws.getCell(`${totalScoreCol}${row}`).value = valTotal;
            ws.getCell(`${totalScoreCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalScoreCol}${row}`).font = { bold: true };
            ws.getCell(`${totalScoreCol}${row}`).border = cellBorderStyle;

            // เฉลี่ย
            ws.getCell(`${avgScoreCol}${row}`).value = Number(vehicle.averageScore.toFixed(1));
            ws.getCell(`${avgScoreCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${avgScoreCol}${row}`).font = { bold: true };
            ws.getCell(`${avgScoreCol}${row}`).border = cellBorderStyle;

            // หมายเหตุ
            ws.getCell(`${remarkCol}${row}`).value = '';
            ws.getCell(`${remarkCol}${row}`).border = cellBorderStyle;

            ws.getRow(row).height = 20;
            currentRow++;
        });

        // ===== แถวสรุปประจํา Section (รวม) =====
        ws.mergeCells(`A${currentRow}:B${currentRow}`);
        ws.getCell(`A${currentRow}`).value = 'รวมคะแนน';
        ws.getCell(`A${currentRow}`).font = { bold: true };
        ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`A${currentRow}`).border = cellBorderStyle;

        if (reportFormat === 'satisfaction') {
            const sumTickets = section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0);
            ws.getCell(`C${currentRow}`).value = sumTickets;
            ws.getCell(`C${currentRow}`).font = { bold: true };
            ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`C${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`C${currentRow}`).border = cellBorderStyle;

            const sumAssess = section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0);
            ws.getCell(`D${currentRow}`).value = sumAssess;
            ws.getCell(`D${currentRow}`).font = { bold: true };
            ws.getCell(`D${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`D${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`D${currentRow}`).border = cellBorderStyle;
        } else if (currentMonthColIndex === 3) {
            const sumTickets = section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0);
            ws.getCell(`C${currentRow}`).value = sumTickets;
            ws.getCell(`C${currentRow}`).font = { bold: true };
            ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`C${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`C${currentRow}`).border = cellBorderStyle;
        }

        // รายเดือน
        for (let i = 0; i < monthCount; i++) {
            const col = allColumns[currentMonthColIndex + i];
            const sum = section.vehicles.reduce((acc, v) => acc + (v.dailyScores[i] || 0), 0);
            ws.getCell(`${col}${currentRow}`).value = reportFormat === 'satisfaction' ? Math.round(sum) : Number(sum.toFixed(1));
            ws.getCell(`${col}${currentRow}`).font = { bold: true };
            ws.getCell(`${col}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`${col}${currentRow}`).border = cellBorderStyle;
        }

        const sectionTotal = section.vehicles.reduce((sum, v) => sum + (v.totalScore || 0), 0);
        ws.getCell(`${totalScoreCol}${currentRow}`).value = reportFormat === 'satisfaction' ? Math.round(sectionTotal) : Number(sectionTotal.toFixed(1));
        ws.getCell(`${totalScoreCol}${currentRow}`).font = { bold: true };
        ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalScoreCol}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${totalScoreCol}${currentRow}`).border = cellBorderStyle;

        // ช่องเขียวระเบิดพลัง
        let weightedAvg = 0;
        if (reportFormat === 'satisfaction') {
            const totalAssess = section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0);
            weightedAvg = totalAssess > 0 ? (sectionTotal / totalAssess) : 0;
        } else {
            weightedAvg = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.averageScore || 0), 0) / section.vehicles.length) : 0;
        }
        ws.getCell(`${avgScoreCol}${currentRow}`).value = Number(weightedAvg.toFixed(1));
        ws.getCell(`${avgScoreCol}${currentRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`${avgScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${avgScoreCol}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF06B050' } };
        ws.getCell(`${avgScoreCol}${currentRow}`).border = cellBorderStyle;

        ws.getCell(`${remarkCol}${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${remarkCol}${currentRow}`).border = cellBorderStyle;

        currentRow++;
    });

    // ===== Footer =====
    const finalRow = currentRow;
    ws.getCell(`A${finalRow}`).value = `FM-MT-17,Rev.00, 23/06/61`;
    ws.getCell(`A${finalRow}`).font = { size: 10 };
    ws.getCell(`A${finalRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    const printDate = dayjs().format('DD/MM/BBBB');
    const printTime = dayjs().format('HH.mm');
    const userName = userInfo?.name || 'ผู้ใช้';
    const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

    const footerStartCol = allColumns[totalColIdx - 2];
    ws.mergeCells(`${footerStartCol}${finalRow}:${lastColumn}${finalRow}`);
    const footerCell = ws.getCell(`${footerStartCol}${finalRow}`);
    footerCell.value = printText;
    footerCell.font = { size: 10 };
    footerCell.alignment = { horizontal: 'right', vertical: 'middle' };

    // สร้างไฟล์ Excel
    const buffer = await workbook.xlsx.writeBuffer();
    const reportName = reportFormat === 'tickets' ? 'รายงานจำนวนใบแจ้งซ่อม ประจำปี' : (reportFormat === 'satisfaction' ? 'รายงานคะแนนความพึงพอใจเฉลี่ย (ดาว) ประจำปี' : 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำปี');
    const filename = `${reportName}_${meta.year || 'unknown'}.xlsx`;
    downloadBlob(buffer, filename);
}
