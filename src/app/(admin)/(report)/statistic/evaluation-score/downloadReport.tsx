'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { formatNumThousand } from '@/utils/numberUtils';

export type EvaluationData = {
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
    dailyStars?: number[];
    assessmentCount?: number;
};

export type EvaluationSection = {
    title: string;
    vehicles: EvaluationData[];
};

export type EvaluationMeta = {
    month?: string;
    year?: string;
    monthYear?: string; // format: "2025-02"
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

// คำนวณจำนวนวันในเดือนที่เลือก
const getDaysInMonth = (monthYear: string): number => {
    if (!monthYear) return 30; // default fallback

    try {
        const [year, month] = monthYear.split('-').map(Number);
        if (isNaN(year) || isNaN(month)) return 30;
        const nextMonth = new Date(year, month, 0);
        return nextMonth.getDate();
    } catch (error) {
        return 30;
    }
};

// แปลงเดือนปีเป็นภาษาไทย
const formatThaiMonthYear = (monthYear?: string) => {
    if (!monthYear) {
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth() + 1;
        const months = [
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ];
        return `เดือน ${months[m - 1]} ${y + 543}`;
    }
    const [yStr, mStr] = monthYear.split("-");
    const y = Number(yStr), m = Number(mStr);
    if (isNaN(y) || isNaN(m) || m < 1 || m > 12) {
        const now = new Date();
        const currentY = now.getFullYear();
        const currentM = now.getMonth() + 1;
        const months = [
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ];
        return `เดือน ${months[currentM - 1]} ${currentY + 543}`;
    }
    const months = [
        "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ];
    return `เดือน ${months[m - 1]} ${y + 543}`;
};

export async function downloadEvaluationScoreReport(
    sections: EvaluationSection[],
    meta: EvaluationMeta,
    userInfo?: { name?: string }
): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('รายงานคะแนนประเมิน');

    const dayCount = getDaysInMonth(meta.monthYear || '');
    const monthLabel = formatThaiMonthYear(meta.monthYear);

    // สร้างคอลัมน์ทั้งหมด
    const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN', 'BO', 'BP', 'BQ', 'BR', 'BS', 'BT', 'BU', 'BV', 'BW', 'BX', 'BY', 'BZ'];

    // กำหนดความกว้างคอลัมน์
    const columnWidths: { key: string; width: number }[] = [];

    // คอลัมน์หลัก
    columnWidths.push({ key: 'A', width: 8 }); // ลำดับ
    columnWidths.push({ key: 'B', width: 25 }); // ชื่อ-นามสกุล
    columnWidths.push({ key: 'C', width: 15 }); // จำนวนใบแจ้งซ่อม

    let currentDayColIndex = 3;
    if (meta.reportFormat === 'satisfaction') {
        columnWidths.push({ key: 'D', width: 15 }); // จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว
        currentDayColIndex = 4;
    } else if (meta.reportFormat === 'tickets') {
        // ลบคอลัมน์ C (จำนวนครั้งสะสม) ออก
        columnWidths.pop(); // เอา C ออก
        currentDayColIndex = 2;
    }

    // คอลัมน์วันที่
    for (let i = 0; i < dayCount; i++) {
        columnWidths.push({ key: allColumns[currentDayColIndex + i], width: 8 });
    }

    // คอลัมน์สรุป
    const summaryStartColIndex = currentDayColIndex + dayCount;
    columnWidths.push({ key: allColumns[summaryStartColIndex], width: 15 }); // คะแนนรวม
    
    let avgColIndex = summaryStartColIndex + 1;
    if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
        columnWidths.push({ key: allColumns[summaryStartColIndex + 1], width: 10 }); // KPI หรือ จำนวนวันทำงาน
        avgColIndex = summaryStartColIndex + 2;
    }
    columnWidths.push({ key: allColumns[avgColIndex], width: 15 }); // ค่าเฉลี่ย

    ws.columns = columnWidths;

    // คำนวณคอลัมน์สุดท้าย
    const lastColumn = allColumns[avgColIndex];

    // ===== หัวรายงาน =====
    ws.mergeCells(`A1:${lastColumn}1`);
    const title = ws.getCell('A1');
    const getExcelTitle = (format: string = 'performance') => {
        switch (format) {
            case 'satisfaction': return 'รายงานคะแนนความพึงพอใจเฉลี่ย (ดาว) ประจำเดือน';
            case 'tickets': return 'รายงานจำนวนใบแจ้งซ่อม ประจำเดือน';
            default: return 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำเดือน (FM-MT-17)';
        }
    };
    title.value = getExcelTitle(meta.reportFormat);
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    // หัวตาราง - แถว 2-3 (รวมช่อง A2-A3)
    ws.mergeCells('A2:A3');
    ws.getCell('A2').value = 'ลำดับ';
    ws.getCell('A2').font = { bold: true };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('A2').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell('A2').border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };
    ws.getRow(2).height = 20;
    ws.getRow(3).height = 20;

    // หัวตาราง - แถว 2-3 (รวมช่อง B2-B3)
    ws.mergeCells('B2:B3');
    ws.getCell('B2').value = 'ชื่อ-นามสกุล';
    ws.getCell('B2').font = { bold: true };
    ws.getCell('B2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('B2').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell('B2').border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // หัวตาราง - แถว 2-3 (รวมช่อง C2-C3)
    if (meta.reportFormat !== 'tickets') {
        ws.mergeCells('C2:C3');
        ws.getCell('C2').value = 'จำนวนใบแจ้งซ่อม';
        ws.getCell('C2').font = { bold: true };
        ws.getCell('C2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
        };
        ws.getCell('C2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
    }

    if (meta.reportFormat === 'satisfaction') {
        ws.mergeCells('D2:D3');
        ws.getCell('D2').value = 'จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว';
        ws.getCell('D2').font = { bold: true, size: 9 };
        ws.getCell('D2').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        ws.getCell('D2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
        };
        ws.getCell('D2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
    }

    // หัวตาราง - แถว 2 (เดือน)
    const monthStartCol = allColumns[currentDayColIndex];
    const monthEndCol = allColumns[currentDayColIndex + dayCount - 1];
    ws.mergeCells(`${monthStartCol}2:${monthEndCol}2`);
    ws.getCell(`${monthStartCol}2`).value = monthLabel;
    ws.getCell(`${monthStartCol}2`).font = { bold: true };
    ws.getCell(`${monthStartCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`${monthStartCol}2`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell(`${monthStartCol}2`).border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // หัวตาราง - แถว 3 (วันที่ 1-31)
    for (let i = 0; i < dayCount; i++) {
        const col = allColumns[currentDayColIndex + i];
        ws.getCell(`${col}3`).value = i + 1;
        ws.getCell(`${col}3`).font = { bold: true, size: 10 };
        ws.getCell(`${col}3`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${col}3`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
        };
        ws.getCell(`${col}3`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
    }

    // หัวตาราง - แถว 2-3 (รวมช่องคะแนนรวม)
    const totalScoreCol = allColumns[summaryStartColIndex];
    ws.mergeCells(`${totalScoreCol}2:${totalScoreCol}3`);
    ws.getCell(`${totalScoreCol}2`).value = meta.reportFormat === 'tickets' ? 'รวม' : 'คะแนนรวม';
    ws.getCell(`${totalScoreCol}2`).font = { bold: true };
    ws.getCell(`${totalScoreCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`${totalScoreCol}2`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell(`${totalScoreCol}2`).border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    let kpiCol = '';
    if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
        // หัวตาราง - แถว 2-3 (รวมช่อง KPI)
        kpiCol = allColumns[summaryStartColIndex + 1];
        ws.mergeCells(`${kpiCol}2:${kpiCol}3`);
        ws.getCell(`${kpiCol}2`).value = meta.reportFormat === 'performance' ? 'จำนวนวันทำงาน' : 'KPI';
        ws.getCell(`${kpiCol}2`).font = { bold: true };
        ws.getCell(`${kpiCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${kpiCol}2`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
        };
        ws.getCell(`${kpiCol}2`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
    }

    // หัวตาราง - แถว 2-3 (รวมช่องค่าเฉลี่ย)
    const avgScoreCol = allColumns[avgColIndex];
    ws.mergeCells(`${avgScoreCol}2:${avgScoreCol}3`);
    ws.getCell(`${avgScoreCol}2`).value = meta.reportFormat === 'tickets' ? 'ค่าเฉลี่ย/วัน' : (meta.reportFormat === 'performance' ? 'ค่าเฉลี่ย/วัน/คน' : 'ค่าเฉลี่ย');
    ws.getCell(`${avgScoreCol}2`).font = { bold: true };
    ws.getCell(`${avgScoreCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`${avgScoreCol}2`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell(`${avgScoreCol}2`).border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // ตั้งค่า freeze panes ให้แถว 1-3 ติดอยู่ด้านบน
    ws.views = [{
        state: 'frozen',
        xSplit: 0,
        ySplit: 3,
        topLeftCell: 'A4',
        activeCell: 'A4'
    }];

    let currentRow = 4;

    // วนลูปตามกลุ่มประเภท (เช่น รถคอนกรีตผสม, รถเทรลเลอร์)
    sections.forEach((section) => {
        const borderStyle = {
            top: { style: 'thin' as const, color: { argb: 'FF000000' } },
            left: { style: 'thin' as const, color: { argb: 'FF000000' } },
            bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
            right: { style: 'thin' as const, color: { argb: 'FF000000' } }
        };

        const sectionFill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: 'FFFAC090' }
        };

        // --- ชื่อกลุ่มประเภท ---
        ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
        ws.getCell(`A${currentRow}`).value = section.title;
        ws.getCell(`A${currentRow}`).font = { bold: true };
        ws.getCell(`A${currentRow}`).alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getCell(`A${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`A${currentRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
        ws.getRow(currentRow).height = 20;
        currentRow++;

        // ข้อมูลแต่ละคน
        section.vehicles.forEach((vehicle, vehicleIndex) => {
            // ลำดับ
            ws.getCell(`A${currentRow}`).value = vehicleIndex + 1;
            ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`A${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ชื่อ-นามสกุล
            ws.getCell(`B${currentRow}`).value = vehicle.name;
            ws.getCell(`B${currentRow}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`B${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // จำนวนใบแจ้งซ่อม
            if (meta.reportFormat !== 'tickets') {
                ws.getCell(`C${currentRow}`).value = vehicle.totalCount || 0;
                ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`C${currentRow}`).border = borderStyle;
            }

            if (meta.reportFormat === 'satisfaction') {
                // จำนวนใบแจ้งซ่อมที่ได้รับการประเมินแล้ว
                ws.getCell(`D${currentRow}`).value = vehicle.assessmentCount || 0;
                ws.getCell(`D${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`D${currentRow}`).border = borderStyle;
            }

            // คะแนนรายวัน
            const dailyData = (meta.reportFormat === 'satisfaction' && vehicle.dailyStars) ? vehicle.dailyStars : vehicle.dailyScores;
            dailyData.forEach((score, dayIndex) => {
                const col = allColumns[currentDayColIndex + dayIndex];
                const cell = ws.getCell(`${col}${currentRow}`);

                // แสดงผลตามเงื่อนไข
                if (score === 0) {
                    cell.value = '-';
                } else {
                    cell.value = score;
                }

                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = borderStyle;

                // เพิ่มสีพื้นหลังและสีตัวอักษรตามคะแนน (เฉพาะ performance)
                if (meta.reportFormat !== 'performance') {
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFFFFFFF' }
                    };
                    cell.font = { color: { argb: 'FF000000' } };
                } else {
                    if (score === 0) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                        cell.font = { color: { argb: 'FF000000' } };
                    } else if (score < 10) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4444' } };
                        cell.font = { color: { argb: 'FFFFFFFF' } };
                    } else {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
                        cell.font = { color: { argb: 'FFFFFFFF' } };
                    }
                }
            });

            // คะแนนรวม
            ws.getCell(`${totalScoreCol}${currentRow}`).value = formatNumThousand(vehicle.totalScore);
            ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalScoreCol}${currentRow}`).border = borderStyle;

            if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
                // จำนวนวันทำงาน / KPI
                const kpiValue = vehicle.workingDays || 0;
                ws.getCell(`${kpiCol}${currentRow}`).value = kpiValue;
                ws.getCell(`${kpiCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`${kpiCol}${currentRow}`).border = borderStyle;
            }

            // ค่าเฉลี่ย
            ws.getCell(`${avgScoreCol}${currentRow}`).value = Number(vehicle.averageScore.toFixed(1));
            ws.getCell(`${avgScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${avgScoreCol}${currentRow}`).border = borderStyle;

            ws.getRow(currentRow).height = 20;
            currentRow++;
        });

        // แถวสรุปสำหรับ Section นี้
        ws.mergeCells(`A${currentRow}:B${currentRow}`);
        ws.getCell(`A${currentRow}`).value = meta.reportFormat === 'tickets' ? 'รวมใบแจ้งซ่อม' : 'รวมคะแนน';
        ws.getCell(`A${currentRow}`).font = { bold: true };
        ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`A${currentRow}`).fill = sectionFill;
        ws.getCell(`A${currentRow}`).border = borderStyle;

        // จำนวนใบแจ้งซ่อมรวม
        if (meta.reportFormat !== 'tickets') {
            ws.getCell(`C${currentRow}`).value = section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0);
            ws.getCell(`C${currentRow}`).font = { bold: true };
            ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`C${currentRow}`).fill = sectionFill;
            ws.getCell(`C${currentRow}`).border = borderStyle;
        }

        if (meta.reportFormat === 'satisfaction') {
            const totalAssessment = section.vehicles.reduce((total, vehicle) => total + (vehicle.assessmentCount || 0), 0);
            ws.getCell(`D${currentRow}`).value = totalAssessment;
            ws.getCell(`D${currentRow}`).font = { bold: true };
            ws.getCell(`D${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`D${currentRow}`).fill = sectionFill;
            ws.getCell(`D${currentRow}`).border = borderStyle;
        }

        // คะแนนรวมรายวัน
        for (let i = 0; i < dayCount; i++) {
            const col = allColumns[currentDayColIndex + i];
            const dayTotal = section.vehicles.reduce((total, vehicle) => {
                const val = meta.reportFormat === 'satisfaction' ? (vehicle.dailyStars?.[i] || 0) : (vehicle.dailyScores[i] || 0);
                return total + val;
            }, 0);
            ws.getCell(`${col}${currentRow}`).value = meta.reportFormat === 'satisfaction' ? dayTotal : Math.round(dayTotal);
            ws.getCell(`${col}${currentRow}`).font = { bold: true };
            ws.getCell(`${col}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${currentRow}`).fill = sectionFill;
            ws.getCell(`${col}${currentRow}`).border = borderStyle;
        }

        // คะแนนรวมทั้งหมด
        const totalScore = section.vehicles.reduce((total, vehicle) => total + (vehicle.totalScore || 0), 0);
        ws.getCell(`${totalScoreCol}${currentRow}`).value = formatNumThousand(Math.round(totalScore));
        ws.getCell(`${totalScoreCol}${currentRow}`).font = { bold: true };
        ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalScoreCol}${currentRow}`).fill = sectionFill;
        ws.getCell(`${totalScoreCol}${currentRow}`).border = borderStyle;

        if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
            // จำนวนวันทำงาน - แสดงผลรวม
            ws.getCell(`${kpiCol}${currentRow}`).value = section.vehicles.reduce((total, vehicle) => total + (vehicle.workingDays || 0), 0);
            ws.getCell(`${kpiCol}${currentRow}`).font = { bold: true };
            ws.getCell(`${kpiCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${kpiCol}${currentRow}`).fill = sectionFill;
            ws.getCell(`${kpiCol}${currentRow}`).border = borderStyle;
        }

        // ค่าเฉลี่ยทั้งหมด: ใช้จำนวนวันที่มีคะแนนจริงเหมือนหน้าบ้าน
        // (เว้นว่างไว้สำหรับ satisfaction)
        if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
            ws.getCell(`${kpiCol}${currentRow}`).fill = sectionFill;
            ws.getCell(`${kpiCol}${currentRow}`).border = borderStyle;
        }

        // ค่าเฉลี่ยทั้งหมด
        let sectionAverage = 0;
        if (meta.reportFormat === 'satisfaction') {
            const totalAssessmentCount = section.vehicles.reduce((total, vehicle) => total + (vehicle.assessmentCount || 0), 0);
            sectionAverage = totalAssessmentCount > 0 ? (totalScore / totalAssessmentCount) : 0;
        } else {
            const totalWorkingDays = section.vehicles.reduce((total, vehicle) => {
                if (!vehicle || !vehicle.dailyScores) return total;
                return total + vehicle.dailyScores.filter(score => score > 0).length;
            }, 0);
            sectionAverage = totalWorkingDays > 0 ? (totalScore / totalWorkingDays) : 0;
        }

        ws.getCell(`${avgScoreCol}${currentRow}`).value = Number(sectionAverage.toFixed(1));
        ws.getCell(`${avgScoreCol}${currentRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`${avgScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${avgScoreCol}${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF06B050' }
        };
        ws.getCell(`${avgScoreCol}${currentRow}`).border = borderStyle;

        currentRow++;

        if (meta.reportFormat !== 'tickets') {
            // ===== แถวสรุป (เฉลี่ย) =====
            ws.mergeCells(`A${currentRow}:B${currentRow}`);
            ws.getCell(`A${currentRow}`).value = meta.reportFormat === 'satisfaction' ? 'รวมคะแนนความพึงพอใจ (เฉลี่ย)' : (meta.reportFormat === 'tickets' ? 'รวมจำนวนครั้ง (เฉลี่ย)' : 'รวมคะแนน (เฉลี่ย)');
            ws.getCell(`A${currentRow}`).font = { bold: true };
            ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`A${currentRow}`).fill = sectionFill;
            ws.getCell(`A${currentRow}`).border = borderStyle;

            // เฉลี่ยจำนวนใบแจ้งซ่อม
            if (meta.reportFormat !== 'tickets') {
                ws.getCell(`C${currentRow}`).value = section.vehicles.length > 0 ? Number((section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0) / section.vehicles.length).toFixed(1)) : 0;
                ws.getCell(`C${currentRow}`).font = { bold: true };
                ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`C${currentRow}`).fill = sectionFill;
                ws.getCell(`C${currentRow}`).border = borderStyle;
            }

            if (meta.reportFormat === 'satisfaction') {
                const avgAssess = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0) / section.vehicles.length) : 0;
                ws.getCell(`D${currentRow}`).value = Number(avgAssess.toFixed(1));
                ws.getCell(`D${currentRow}`).font = { bold: true };
                ws.getCell(`D${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`D${currentRow}`).fill = sectionFill;
                ws.getCell(`D${currentRow}`).border = borderStyle;
            }

            // เฉลี่ยรายวัน
            for (let i = 0; i < dayCount; i++) {
                const col = allColumns[currentDayColIndex + i];
                const dayTotal = section.vehicles.reduce((sum, v) => {
                    const val = meta.reportFormat === 'satisfaction' ? (v.dailyStars?.[i] || 0) : (v.dailyScores?.[i] || 0);
                    return sum + val;
                }, 0);
                const activeCount = section.vehicles.filter(v => {
                    if (meta.reportFormat === 'satisfaction') {
                        return (v.dailyStars && v.dailyStars[i] > 0);
                    } else {
                        return (v.dailyScores && v.dailyScores[i] > 0);
                    }
                }).length;
                const dayAvg = activeCount > 0 ? dayTotal / activeCount : 0;

                ws.getCell(`${col}${currentRow}`).value = dayAvg > 0 ? Number(dayAvg.toFixed(1)) : 0;
                ws.getCell(`${col}${currentRow}`).font = { bold: true };
                ws.getCell(`${col}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`${col}${currentRow}`).fill = sectionFill;
                ws.getCell(`${col}${currentRow}`).border = borderStyle;
            }

            // เฉลี่ยคะแนนรวม
            const avgTotalScore = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.totalScore || 0), 0) / section.vehicles.length) : 0;
            ws.getCell(`${totalScoreCol}${currentRow}`).value = Number(avgTotalScore.toFixed(1));
            ws.getCell(`${totalScoreCol}${currentRow}`).font = { bold: true, color: { argb: 'FF000000' } };
            ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalScoreCol}${currentRow}`).fill = sectionFill;
            ws.getCell(`${totalScoreCol}${currentRow}`).border = borderStyle;

            if (meta.reportFormat !== 'satisfaction' && meta.reportFormat !== 'tickets') {
                // เฉลี่ยวันทำงาน
                const avgWorkingDays = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.workingDays || 0), 0) / section.vehicles.length) : 0;
                ws.getCell(`${kpiCol}${currentRow}`).value = Number(avgWorkingDays.toFixed(1));
                ws.getCell(`${kpiCol}${currentRow}`).font = { bold: true };
                ws.getCell(`${kpiCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`${kpiCol}${currentRow}`).fill = sectionFill;
                ws.getCell(`${kpiCol}${currentRow}`).border = borderStyle;
            }

            // เฉลี่ยของค่าเฉลี่ย
            let avgOfAvg = 0;
            if (meta.reportFormat === 'satisfaction') {
                const totalScoreSum = section.vehicles.reduce((sum, v) => sum + (v.totalScore || 0), 0);
                const totalAssessments = section.vehicles.reduce((sum, v) => sum + (v.assessmentCount || 0), 0);
                avgOfAvg = totalAssessments > 0 ? (totalScoreSum / totalAssessments) : 0;
            } else {
                avgOfAvg = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.averageScore || 0), 0) / section.vehicles.length) : 0;
            }
            
            ws.getCell(`${avgScoreCol}${currentRow}`).value = Number(avgOfAvg.toFixed(1));
            ws.getCell(`${avgScoreCol}${currentRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
            ws.getCell(`${avgScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${avgScoreCol}${currentRow}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF06B050' }
            };
            ws.getCell(`${avgScoreCol}${currentRow}`).border = borderStyle;

            ws.getRow(currentRow).height = 20;
            currentRow++;
        }
    });

    // เพิ่มข้อความ FM-MT-17,Rev.00 หลังจากแถวสุดท้าย 1 แถว
    const footerRow = currentRow + 2; // หลังจากแถวสุดท้าย 1 แถว
    const currentDate = dayjs().format('DD/MM/BBBB');
    // ws.getCell(`A${footerRow}`).value = `FM-MT-17,Rev.00, ${currentDate}`;
    ws.getCell(`A${footerRow}`).value = `FM-MT-17,Rev.00, 23/06/61`;
    ws.getCell(`A${footerRow}`).font = { size: 10 };
    ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // เพิ่มข้อความพิมพ์โดยในแถวเดียวกัน ช่อง 5 สุดท้าย (นับจากข้างหลัง) ถึงช่องสุดท้าย
    const printDate = dayjs().format('DD/MM/BBBB');
    const printTime = dayjs().format('HH.mm');
    const userName = userInfo?.name || 'ผู้ใช้';
    const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

    // คำนวณช่อง 5 สุดท้าย (นับจากข้างหลัง) ถึงช่องสุดท้าย
    const lastColumnIndex = avgColIndex;
    const startPrintCol = allColumns[lastColumnIndex - 4]; // ช่อง 5 สุดท้าย
    const endPrintCol = allColumns[lastColumnIndex]; // ช่องสุดท้าย

    ws.mergeCells(`${startPrintCol}${footerRow}:${endPrintCol}${footerRow}`);
    ws.getCell(`${startPrintCol}${footerRow}`).value = printText;
    ws.getCell(`${startPrintCol}${footerRow}`).font = { size: 10 };
    ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // ตั้งค่าให้ข้อความชิดขอบซ้ายของช่องเริ่มต้น
    ws.getColumn(startPrintCol).width = 12; // กำหนดความกว้างช่องเริ่มต้น
    ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // สร้างไฟล์ Excel
    const buffer = await workbook.xlsx.writeBuffer();
    
    let reportName = 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำเดือน (FM-MT-17)';
    if (meta.reportFormat === 'satisfaction') {
        reportName = 'รายงานคะแนนความพึงพอใจเฉลี่ย (ดาว) ประจำเดือน';
    } else if (meta.reportFormat === 'tickets') {
        reportName = 'รายงานจำนวนใบแจ้งซ่อม ประจำเดือน';
    }
    
    const filename = `${reportName}_${meta.monthYear || 'unknown'}.xlsx`;
    downloadBlob(buffer, filename);
}
