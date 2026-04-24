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

    // ล็อค 3 แถวแรก (header rows)
    ws.views = [{
        state: 'frozen',
        ySplit: 3
    }];

    const yearLabel = formatThaiYear(meta.year || '');
    const monthCount = 12; // 12 เดือน

    // สร้างคอลัมน์ทั้งหมด
    const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN', 'BO', 'BP', 'BQ', 'BR', 'BS', 'BT', 'BU', 'BV', 'BW', 'BX', 'BY', 'BZ'];

    // กำหนดความกว้างคอลัมน์
    const columnWidths: { key: string; width: number }[] = [];

    // คอลัมน์หลัก
    columnWidths.push({ key: 'A', width: 8 }); // ลำดับ
    columnWidths.push({ key: 'B', width: 25 }); // ชื่อ-นามสกุล
    columnWidths.push({ key: 'C', width: 15 }); // จำนวนครั้ง

    // คอลัมน์เดือน (12 เดือน)
    for (let i = 0; i < monthCount; i++) {
        columnWidths.push({ key: allColumns[3 + i], width: 8 });
    }

    // คอลัมน์สรุป
    columnWidths.push({ key: allColumns[3 + monthCount], width: 15 }); // คะแนนรวม
    columnWidths.push({ key: allColumns[4 + monthCount], width: 10 }); // KPI
    columnWidths.push({ key: allColumns[5 + monthCount], width: 15 }); // ค่าเฉลี่ย

    ws.columns = columnWidths;

    // คำนวณคอลัมน์สุดท้าย
    const lastColumn = allColumns[5 + monthCount]; // A, B, C + เดือน + 3 คอลัมน์สรุป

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
    ws.mergeCells('C2:C3');
    ws.getCell('C2').value = meta.reportFormat === 'tickets' ? 'จำนวนครั้งสะสม' : 'จำนวนครั้ง';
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

    // หัวตาราง - แถว 2 (ปี)
    const yearStartCol = allColumns[3];
    const yearEndCol = allColumns[2 + monthCount];
    ws.mergeCells(`${yearStartCol}2:${yearEndCol}2`);
    ws.getCell(`${yearStartCol}2`).value = yearLabel;
    ws.getCell(`${yearStartCol}2`).font = { bold: true };
    ws.getCell(`${yearStartCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`${yearStartCol}2`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell(`${yearStartCol}2`).border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // หัวตาราง - แถว 3 (เดือน ม.ค.-ธ.ค.)
    const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    for (let i = 0; i < monthCount; i++) {
        const col = allColumns[3 + i];
        ws.getCell(`${col}3`).value = monthNames[i];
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
    const totalScoreCol = allColumns[3 + monthCount];
    ws.mergeCells(`${totalScoreCol}2:${totalScoreCol}3`);
    ws.getCell(`${totalScoreCol}2`).value = meta.reportFormat === 'tickets' ? 'รวมจำนวนครั้ง' : 'คะแนนรวม';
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

    // หัวตาราง - แถว 2-3 (รวมช่อง KPI)
    const kpiCol = allColumns[4 + monthCount];
    ws.mergeCells(`${kpiCol}2:${kpiCol}3`);
    ws.getCell(`${kpiCol}2`).value = 'KPI';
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

    // หัวตาราง - แถว 2-3 (รวมช่องค่าเฉลี่ย)
    const averageCol = allColumns[5 + monthCount];
    ws.mergeCells(`${averageCol}2:${averageCol}3`);
    ws.getCell(`${averageCol}2`).value = 'ค่าเฉลี่ย';
    ws.getCell(`${averageCol}2`).font = { bold: true };
    ws.getCell(`${averageCol}2`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`${averageCol}2`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
    };
    ws.getCell(`${averageCol}2`).border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
    };

    // ===== ข้อมูลแต่ละ section =====
    let currentRow = 4;

    sections.forEach((section, sectionIndex) => {
        // Section title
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

        // ข้อมูลแต่ละ vehicle
        section.vehicles.forEach((vehicle, vehicleIndex) => {
            const row = currentRow;

            // ลำดับ
            ws.getCell(`A${row}`).value = vehicleIndex + 1;
            ws.getCell(`A${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`A${row}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ชื่อ-นามสกุล
            ws.getCell(`B${row}`).value = vehicle.name;
            ws.getCell(`B${row}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`B${row}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // จำนวนครั้ง
            ws.getCell(`C${row}`).value = vehicle.totalCount;
            ws.getCell(`C${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`C${row}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // คะแนนรายเดือน
            vehicle.dailyScores.forEach((score, monthIndex) => {
                const col = allColumns[3 + monthIndex];
                const cell = ws.getCell(`${col}${row}`);

                // แสดงผลตามเงื่อนไข
                if (score === 0) {
                    cell.value = '-';
                } else {
                    cell.value = score;
                }

                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // เพิ่มสีพื้นหลังและสีตัวอักษรตามคะแนน
                if (score === 0) {
                    // พื้นหลังขาวสำหรับคะแนน 0
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFFFFFFF' } // สีขาว
                    };
                    cell.font = { color: { argb: 'FF000000' } }; // ตัวหนังสือสีดำ
                } else {
                    // เดือนกุมภาพันธ์ (index 1) ใช้เกณฑ์ 240, เดือนอื่นใช้ 260
                    const threshold = monthIndex === 1 ? 240 : 260;

                    if (score < threshold) {
                        // สีแดงสดสำหรับคะแนนต่ำกว่าเกณฑ์
                        cell.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: { argb: 'FFEF4444' } // สีแดงสด
                        };
                        cell.font = { color: { argb: 'FFFFFFFF' } }; // ตัวหนังสือสีขาว
                    } else {
                        // สีเขียวโทนสว่างสำหรับคะแนนตามเกณฑ์ขึ้นไป
                        cell.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: { argb: 'FF16A34A' } // สีเขียวโทนสว่าง
                        };
                        cell.font = { color: { argb: 'FFFFFFFF' } }; // ตัวหนังสือสีขาว
                    }
                }
            });

            // คะแนนรวม
            ws.getCell(`${totalScoreCol}${row}`).value = formatNumThousand(vehicle.totalScore);
            ws.getCell(`${totalScoreCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalScoreCol}${row}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // KPI
            const kpiValue = '3100'; // สำหรับรายปีใช้ 3100
            ws.getCell(`${kpiCol}${row}`).value = formatNumThousand(3100);
            ws.getCell(`${kpiCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${kpiCol}${row}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ค่าเฉลี่ย
            ws.getCell(`${averageCol}${row}`).value = Number(vehicle.averageScore.toFixed(1));
            ws.getCell(`${averageCol}${row}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${averageCol}${row}`).border = {
                top: { style: 'thin' as const, color: { argb: 'FF000000' } },
                left: { style: 'thin' as const, color: { argb: 'FF000000' } },
                bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
                right: { style: 'thin' as const, color: { argb: 'FF000000' } }
            };

            ws.getRow(row).height = 20;
            currentRow++;
        });

        // แถวสรุปสำหรับ section นี้
        const summaryRow = currentRow;
        ws.mergeCells(`A${summaryRow}:B${summaryRow}`);
        ws.getCell(`A${summaryRow}`).value = meta.reportFormat === 'tickets' ? 'รวมจำนวนครั้ง' : 'รวมคะแนน';
        ws.getCell(`A${summaryRow}`).font = { bold: true };
        ws.getCell(`A${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`A${summaryRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`A${summaryRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell(`C${summaryRow}`).value = section.vehicles.reduce((total, vehicle) => total + vehicle.totalCount, 0);
        ws.getCell(`C${summaryRow}`).font = { bold: true };
        ws.getCell(`C${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`C${summaryRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`C${summaryRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // คะแนนรวมรายเดือน
        for (let monthIndex = 0; monthIndex < monthCount; monthIndex++) {
            const col = allColumns[3 + monthIndex];
            const monthTotal = section.vehicles.reduce((total, vehicle) => {
                return total + (vehicle.dailyScores[monthIndex] || 0);
            }, 0);
            ws.getCell(`${col}${summaryRow}`).value = Math.round(monthTotal);
            ws.getCell(`${col}${summaryRow}`).font = { bold: true };
            ws.getCell(`${col}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${summaryRow}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFAC090' } // สี #fac090
            };
            ws.getCell(`${col}${summaryRow}`).border = {
                top: { style: 'thin' as const, color: { argb: 'FF000000' } },
                left: { style: 'thin' as const, color: { argb: 'FF000000' } },
                bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
                right: { style: 'thin' as const, color: { argb: 'FF000000' } }
            };
        }

        // คะแนนรวมทั้งหมด
        const totalScore = section.vehicles.reduce((total, vehicle) => total + vehicle.totalScore, 0);
        ws.getCell(`${totalScoreCol}${summaryRow}`).value = formatNumThousand(Math.round(totalScore));
        ws.getCell(`${totalScoreCol}${summaryRow}`).font = { bold: true };
        ws.getCell(`${totalScoreCol}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalScoreCol}${summaryRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`${totalScoreCol}${summaryRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // KPI - เว้นว่างไว้
        ws.getCell(`${kpiCol}${summaryRow}`).value = '';
        ws.getCell(`${kpiCol}${summaryRow}`).font = { bold: true };
        ws.getCell(`${kpiCol}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${kpiCol}${summaryRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`${kpiCol}${summaryRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ค่าเฉลี่ยทั้งหมด
        const totalWorkingMonths = section.vehicles.reduce((total, vehicle) => {
            return total + vehicle.dailyScores.filter(score => score > 0).length;
        }, 0);
        const averageScore = totalWorkingMonths > 0 ? totalScore / totalWorkingMonths : 0;
        ws.getCell(`${averageCol}${summaryRow}`).value = Number(averageScore.toFixed(1)) || 0;
        ws.getCell(`${averageCol}${summaryRow}`).font = { bold: true };
        ws.getCell(`${averageCol}${summaryRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${averageCol}${summaryRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF06B050' } // สีเขียวอ่อน - เฉพาะช่องค่าเฉลี่ย
        };
        ws.getCell(`${averageCol}${summaryRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`${averageCol}${summaryRow}`).border = {
            top: { style: 'thin' as const, color: { argb: 'FF000000' } },
            left: { style: 'thin' as const, color: { argb: 'FF000000' } },
            bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
            right: { style: 'thin' as const, color: { argb: 'FF000000' } }
        };

        currentRow++;

        // ===== แถวสรุป (เฉลี่ย) =====
        const avgRow = currentRow;
        ws.mergeCells(`A${avgRow}:B${avgRow}`);
        ws.getCell(`A${avgRow}`).value = meta.reportFormat === 'tickets' ? 'รวมจำนวนครั้ง (เฉลี่ย)' : 'รวมคะแนน (เฉลี่ย)';
        ws.getCell(`A${avgRow}`).font = { bold: true };
        ws.getCell(`A${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`A${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`A${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        // เฉลี่ยจำนวนครั้ง
        const avgTasksYear = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.totalCount || 0), 0) / section.vehicles.length) : 0;
        ws.getCell(`C${avgRow}`).value = Number(avgTasksYear.toFixed(1));
        ws.getCell(`C${avgRow}`).font = { bold: true };
        ws.getCell(`C${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`C${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`C${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        // เฉลี่ยรายเดือน
        for (let mIndex = 0; mIndex < monthCount; mIndex++) {
            const col = allColumns[3 + mIndex];
            const mTotal = section.vehicles.reduce((total, v) => total + (v.dailyScores?.[mIndex] || 0), 0);
            const mActiveCount = section.vehicles.filter(v => v.dailyScores && v.dailyScores[mIndex] > 0).length;
            const mAvg = mActiveCount > 0 ? mTotal / mActiveCount : 0;

            ws.getCell(`${col}${avgRow}`).value = mAvg > 0 ? Number(mAvg.toFixed(1)) : 0;
            ws.getCell(`${col}${avgRow}`).font = { bold: true };
            ws.getCell(`${col}${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
            ws.getCell(`${col}${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        }

        // เฉลี่ยคะแนนรวม
        const avgTotalScoreYear = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.totalScore || 0), 0) / section.vehicles.length) : 0;
        ws.getCell(`${totalScoreCol}${avgRow}`).value = Number(avgTotalScoreYear.toFixed(1));
        ws.getCell(`${totalScoreCol}${avgRow}`).font = { bold: true, color: { argb: 'FF000000' } };
        ws.getCell(`${totalScoreCol}${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalScoreCol}${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${totalScoreCol}${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        // เฉลี่ยวันทำงาน (รายปีคือเฉลี่ยเดือนที่ทำงาน)
        const avgWorkingMonthsYear = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.workingDays || 0), 0) / section.vehicles.length) : 0;
        ws.getCell(`${kpiCol}${avgRow}`).value = Number(avgWorkingMonthsYear.toFixed(1));
        ws.getCell(`${kpiCol}${avgRow}`).font = { bold: true };
        ws.getCell(`${kpiCol}${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${kpiCol}${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAC090' } };
        ws.getCell(`${kpiCol}${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        // เฉลี่ยของค่าเฉลี่ย
        const avgOfAvgYear = section.vehicles.length > 0 ? (section.vehicles.reduce((sum, v) => sum + (v.averageScore || 0), 0) / section.vehicles.length) : 0;
        ws.getCell(`${averageCol}${avgRow}`).value = Number(avgOfAvgYear.toFixed(1));
        ws.getCell(`${averageCol}${avgRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`${averageCol}${avgRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${averageCol}${avgRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF06B050' } };
        ws.getCell(`${averageCol}${avgRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        ws.getRow(avgRow).height = 20;
        currentRow++;

        ws.getRow(summaryRow).height = 20;
        currentRow++;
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
    const lastColumnIndex = 3 + monthCount + 1; // คอลัมน์สุดท้าย (A,B,C + เดือน + 2 คอลัมน์สรุป)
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
    const reportName = meta.reportFormat === 'tickets' ? 'รายงานจำนวนใบแจ้งซ่อม ประจำปี' : (meta.reportFormat === 'satisfaction' ? 'รายงานคะแนนความพึงพอใจเฉลี่ย (ดาว) ประจำปี' : 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำปี');
    const filename = `${reportName}_${meta.year || 'unknown'}.xlsx`;
    downloadBlob(buffer, filename);
}