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

    // กำหนดความกว้างคอลัมน์ตามโครงสร้างใหม่: ลำดับ(A), ชื่อ(B), 12เดือน(C-N), รวม(O), เฉลี่ย(P), หมายเหตุ(Q)
    const columnWidths: { key: string; width: number }[] = [];
    columnWidths.push({ key: 'A', width: 8 }); // ลำดับ
    columnWidths.push({ key: 'B', width: 30 }); // ชื่อ-นามสกุล

    // คอลัมน์เดือน (12 เดือน) เริ่มที่ C(2)
    for (let i = 0; i < monthCount; i++) {
        columnWidths.push({ key: allColumns[2 + i], width: 8 });
    }

    // คอลัมน์สรุป
    const totalColIdx = 2 + monthCount; // O
    const averageColIdx = totalColIdx + 1; // P
    const remarkColIdx = averageColIdx + 1; // Q

    columnWidths.push({ key: allColumns[totalColIdx], width: 15 }); // รวม
    columnWidths.push({ key: allColumns[averageColIdx], width: 15 }); // เฉลี่ย
    columnWidths.push({ key: allColumns[remarkColIdx], width: 20 }); // หมายเหตุ

    ws.columns = columnWidths;

    const lastColumn = allColumns[remarkColIdx];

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

    // ลำดับ (A2:A3)
    ws.mergeCells('A2:A3');
    ws.getCell('A2').value = 'ลำดับ';
    Object.assign(ws.getCell('A2'), headerStyle);

    // ชื่อ-นามสกุล (B2:B3)
    ws.mergeCells('B2:B3');
    ws.getCell('B2').value = 'ชื่อ-นามสกุล';
    Object.assign(ws.getCell('B2'), headerStyle);

    // ปี (C2:N2)
    const yearStartCol = allColumns[2];
    const yearEndCol = allColumns[1 + monthCount];
    ws.mergeCells(`${yearStartCol}2:${yearEndCol}2`);
    ws.getCell(`${yearStartCol}2`).value = yearLabel;
    Object.assign(ws.getCell(`${yearStartCol}2`), headerStyle);

    // รายชื่อเดือน (C3:N3)
    const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    for (let i = 0; i < monthCount; i++) {
        const col = allColumns[2 + i];
        ws.getCell(`${col}3`).value = monthNames[i];
        Object.assign(ws.getCell(`${col}3`), headerStyle);
        ws.getCell(`${col}3`).font = { bold: true, size: 10 };
    }

    // รวม (O2:O3)
    const totalCol = allColumns[totalColIdx];
    ws.mergeCells(`${totalCol}2:${totalCol}3`);
    ws.getCell(`${totalCol}2`).value = 'รวม';
    Object.assign(ws.getCell(`${totalCol}2`), headerStyle);

    // เฉลี่ย (P2:P3)
    const averageCol = allColumns[averageColIdx];
    ws.mergeCells(`${averageCol}2:${averageCol}3`);
    ws.getCell(`${averageCol}2`).value = 'เฉลี่ย';
    Object.assign(ws.getCell(`${averageCol}2`), headerStyle);

    // หมายเหตุ (Q2:Q3)
    const remarkCol = allColumns[remarkColIdx];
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

        // ข้อมูลแต่ละพนักงาน/พาหนะ
        section.vehicles.forEach((vehicle, vehicleIndex) => {
            const row = currentRow;

            // ลำดับ
            ws.getCell(`A${row}`).value = vehicleIndex + 1;
            ws.getCell(`A${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`A${row}`).border = cellBorderStyle;

            // ชื่อ-นามสกุล
            ws.getCell(`B${row}`).value = vehicle.name;
            ws.getCell(`B${row}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`B${row}`).border = cellBorderStyle;

            // คะแนนรายเดือน
            vehicle.dailyScores.forEach((score, monthIndex) => {
                const col = allColumns[2 + monthIndex];
                const cell = ws.getCell(`${col}${row}`);

                if (score === 0) {
                    cell.value = '-';
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                    cell.font = { color: { argb: 'FF000000' } };
                } else {
                    // ปรับทศนิยมตามประเภทรายงาน
                    if (reportFormat === 'satisfaction' || reportFormat === 'tickets') {
                        cell.value = Math.round(score);
                    } else {
                        cell.value = Number(score.toFixed(2));
                    }

                    // จัดสีพื้นหลังสำหรับ Performance
                    if (reportFormat === 'performance') {
                        const threshold = monthIndex === 1 ? 240 : 260;
                        if (score < threshold) {
                            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4444' } };
                            cell.font = { color: { argb: 'FFFFFFFF' } };
                        } else {
                            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
                            cell.font = { color: { argb: 'FFFFFFFF' } };
                        }
                    } else {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                        cell.font = { color: { argb: 'FF000000' } };
                    }
                }

                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = cellBorderStyle;
                if (reportFormat === 'performance') {
                    cell.numFmt = '0.00';
                }
            });

            // รวม
            const valTotal = (reportFormat === 'satisfaction' || reportFormat === 'tickets') ? Math.round(vehicle.totalScore) : Number(vehicle.totalScore.toFixed(2));
            ws.getCell(`${totalCol}${row}`).value = valTotal;
            ws.getCell(`${totalCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalCol}${row}`).font = { bold: true };
            ws.getCell(`${totalCol}${row}`).border = cellBorderStyle;
            if (reportFormat === 'performance') {
                ws.getCell(`${totalCol}${row}`).numFmt = '0.00';
            }

            // เฉลี่ย
            const avgCell = ws.getCell(`${averageCol}${row}`);
            avgCell.value = Number(vehicle.averageScore.toFixed(2));
            avgCell.alignment = { horizontal: 'center', vertical: 'middle' };
            avgCell.font = { bold: true };
            avgCell.border = cellBorderStyle;
            avgCell.numFmt = '0.00';

            // หมายเหตุ
            ws.getCell(`${remarkCol}${row}`).value = '';
            ws.getCell(`${remarkCol}${row}`).border = cellBorderStyle;

            ws.getRow(row).height = 20;
            currentRow++;
        });

        // แถวสรุปประจำ Section
        const summaryRow = currentRow;
        ws.mergeCells(`A${summaryRow}:B${summaryRow}`);
        ws.getCell(`A${summaryRow}`).value = reportFormat === 'tickets' ? 'รวมจำนวนครั้ง' : 'รวมคะแนน';
        ws.getCell(`A${summaryRow}`).font = { bold: true };
        ws.getCell(`A${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`A${summaryRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`A${summaryRow}`).border = cellBorderStyle;

        // สรุปรายเดือน
        for (let monthIndex = 0; monthIndex < monthCount; monthIndex++) {
            const col = allColumns[2 + monthIndex];
            const monthTotal = section.vehicles.reduce((total, vehicle) => {
                return total + (vehicle.dailyScores[monthIndex] || 0);
            }, 0);

            if (reportFormat === 'satisfaction' || reportFormat === 'tickets') {
                ws.getCell(`${col}${summaryRow}`).value = Math.round(monthTotal);
            } else {
                ws.getCell(`${col}${summaryRow}`).value = Number(monthTotal.toFixed(2));
            }

            ws.getCell(`${col}${summaryRow}`).font = { bold: true };
            ws.getCell(`${col}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${summaryRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`${col}${summaryRow}`).border = cellBorderStyle;
            if (reportFormat === 'performance') {
                ws.getCell(`${col}${summaryRow}`).numFmt = '0.00';
            }
        }

        // รวมคะแนนทั้งหมดของ Section
        const totalScore = section.vehicles.reduce((total, vehicle) => total + vehicle.totalScore, 0);
        const displayTotal = (reportFormat === 'satisfaction' || reportFormat === 'tickets') ? Math.round(totalScore) : Number(totalScore.toFixed(2));
        ws.getCell(`${totalCol}${summaryRow}`).value = displayTotal;
        ws.getCell(`${totalCol}${summaryRow}`).font = { bold: true };
        ws.getCell(`${totalCol}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalCol}${summaryRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${totalCol}${summaryRow}`).border = cellBorderStyle;
        if (reportFormat === 'performance') {
            ws.getCell(`${totalCol}${summaryRow}`).numFmt = '0.00';
        }

        // ค่าเฉลี่ยทั้งหมดของ Section
        const totalWorkingMonths = section.vehicles.reduce((total, vehicle) => {
            return total + vehicle.dailyScores.filter(score => score > 0).length;
        }, 0);
        const averageSectionScore = totalWorkingMonths > 0 ? (totalScore / totalWorkingMonths) : 0;
        const avgSectionCell = ws.getCell(`${averageCol}${summaryRow}`);
        avgSectionCell.value = Number(averageSectionScore.toFixed(2));
        avgSectionCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        avgSectionCell.alignment = { horizontal: 'center', vertical: 'middle' };
        avgSectionCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF06B050' } };
        avgSectionCell.border = cellBorderStyle;
        avgSectionCell.numFmt = '0.00';

        // หมายเหตุ (ว่าง)
        ws.getCell(`${remarkCol}${summaryRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${remarkCol}${summaryRow}`).border = cellBorderStyle;

        ws.getRow(summaryRow).height = 20;
        currentRow += 2; // เว้นบรรทัดสำหรับ Section ถัดไป
    });

    // ===== Footer =====
    const finalRow = currentRow;
    // FM-MT-17
    ws.getCell(`A${finalRow}`).value = `FM-MT-17,Rev.00, 23/06/61`;
    ws.getCell(`A${finalRow}`).font = { size: 10 };
    ws.getCell(`A${finalRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // พิมพ์โดย...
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
