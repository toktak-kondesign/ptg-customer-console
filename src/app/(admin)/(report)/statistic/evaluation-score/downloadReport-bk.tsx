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
    dailyScores: number[];
};

export type EvaluationSection = {
    title: string;
    vehicles: EvaluationData[];
};

export type EvaluationMeta = {
    month?: string;
    year?: string;
    monthYear?: string; // format: "2025-02"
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
    columnWidths.push({ key: 'C', width: 15 }); // จำนวนครั้ง

    // คอลัมน์วันที่
    for (let i = 0; i < dayCount; i++) {
        columnWidths.push({ key: allColumns[3 + i], width: 8 });
    }

    // คอลัมน์สรุป
    columnWidths.push({ key: allColumns[3 + dayCount], width: 15 }); // คะแนนรวม
    columnWidths.push({ key: allColumns[4 + dayCount], width: 10 }); // KPI
    columnWidths.push({ key: allColumns[5 + dayCount], width: 15 }); // ค่าเฉลี่ย

    ws.columns = columnWidths;

    // คำนวณคอลัมน์สุดท้าย
    const lastColumn = allColumns[5 + dayCount]; // A, B, C + วันที่ + 3 คอลัมน์สรุป

    // ===== หัวรายงาน =====
    ws.mergeCells(`A1:${lastColumn}1`);
    const title = ws.getCell('A1');
    title.value = 'รายงานผลการปฏิบัติงานของพนักงาน (คะแนนประเมิน) ประจำเดือน (FM-MT-17)';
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
    ws.getCell('C2').value = 'จำนวนครั้ง';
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

    // หัวตาราง - แถว 2 (เดือน)
    const monthStartCol = allColumns[3];
    const monthEndCol = allColumns[2 + dayCount];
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
        const col = allColumns[3 + i];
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
    const totalScoreCol = allColumns[3 + dayCount];
    ws.mergeCells(`${totalScoreCol}2:${totalScoreCol}3`);
    ws.getCell(`${totalScoreCol}2`).value = 'คะแนนรวม';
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
    const kpiCol = allColumns[4 + dayCount];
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
    const averageCol = allColumns[5 + dayCount];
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

    // ตั้งค่า freeze panes ให้แถว 1-3 ติดอยู่ด้านบน
    ws.views = [{
        state: 'frozen',
        xSplit: 0,
        ySplit: 3,
        topLeftCell: 'A4',
        activeCell: 'A4'
    }];

    let currentRow = 4;

    // ===== ข้อมูลแต่ละ Section =====
    sections.forEach((section, sectionIndex) => {
        // หัว Section
        ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
        ws.getCell(`A${currentRow}`).value = section.title;
        ws.getCell(`A${currentRow}`).font = { bold: true };
        ws.getCell(`A${currentRow}`).alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getCell(`A${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' } // สี #dcedf3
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

            // จำนวนครั้ง
            ws.getCell(`C${currentRow}`).value = vehicle.totalCount;
            ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`C${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // คะแนนรายวัน
            vehicle.dailyScores.forEach((score, dayIndex) => {
                const col = allColumns[3 + dayIndex];
                const cell = ws.getCell(`${col}${currentRow}`);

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
                } else if (score < 10) {
                    // สีแดงสดสำหรับคะแนนต่ำกว่า 10
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFEF4444' } // สีแดงสด
                    };
                    cell.font = { color: { argb: 'FFFFFFFF' } }; // ตัวหนังสือสีขาว
                } else {
                    // สีเขียวโทนสว่างสำหรับคะแนน 10 ขึ้นไป
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF16A34A' } // สีเขียวโทนสว่าง
                    };
                    cell.font = { color: { argb: 'FFFFFFFF' } }; // ตัวหนังสือสีขาว
                }
            });

            // คะแนนรวม
            ws.getCell(`${totalScoreCol}${currentRow}`).value = formatNumThousand(vehicle.totalScore);
            ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${totalScoreCol}${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // KPI
            const month = parseInt(meta.monthYear?.split('-')[1] || '1');
            const kpiValue = month === 2 ? '240' : '260';
            ws.getCell(`${kpiCol}${currentRow}`).value = kpiValue;
            ws.getCell(`${kpiCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${kpiCol}${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ค่าเฉลี่ย
            ws.getCell(`${averageCol}${currentRow}`).value = vehicle.averageScore.toFixed(1);
            ws.getCell(`${averageCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${averageCol}${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            ws.getRow(currentRow).height = 20;
            currentRow++;
        });

        // แถวสรุปสำหรับ Section นี้
        ws.mergeCells(`A${currentRow}:B${currentRow}`);
        ws.getCell(`A${currentRow}`).value = 'รวมคะแนน';
        ws.getCell(`A${currentRow}`).font = { bold: true };
        ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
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

        // จำนวนครั้งรวม
        const totalCount = section.vehicles.reduce((total, vehicle) => total + (vehicle.totalCount || 0), 0);
        ws.getCell(`C${currentRow}`).value = totalCount;
        ws.getCell(`C${currentRow}`).font = { bold: true };
        ws.getCell(`C${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`C${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`C${currentRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // คะแนนรวมรายวัน
        for (let i = 0; i < dayCount; i++) {
            const col = allColumns[3 + i];
            const dayTotal = section.vehicles.reduce((total, vehicle) => {
                return total + (vehicle.dailyScores[i] || 0);
            }, 0);
            ws.getCell(`${col}${currentRow}`).value = Math.round(dayTotal);
            ws.getCell(`${col}${currentRow}`).font = { bold: true };
            ws.getCell(`${col}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${col}${currentRow}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFAC090' } // สี #fac090
            };
            ws.getCell(`${col}${currentRow}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        }

        // คะแนนรวมทั้งหมด
        const totalScore = section.vehicles.reduce((total, vehicle) => total + (vehicle.totalScore || 0), 0);
        ws.getCell(`${totalScoreCol}${currentRow}`).value = formatNumThousand(Math.round(totalScore));
        ws.getCell(`${totalScoreCol}${currentRow}`).font = { bold: true };
        ws.getCell(`${totalScoreCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${totalScoreCol}${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`${totalScoreCol}${currentRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // KPI - เว้นว่างไว้
        ws.getCell(`${kpiCol}${currentRow}`).value = '';
        ws.getCell(`${kpiCol}${currentRow}`).font = { bold: true };
        ws.getCell(`${kpiCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${kpiCol}${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFAC090' } // สี #fac090
        };
        ws.getCell(`${kpiCol}${currentRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ค่าเฉลี่ยทั้งหมด: ใช้จำนวนวันที่มีคะแนนจริงเหมือนหน้าบ้าน
        const totalWorkingDays = section.vehicles.reduce((total, vehicle) => {
            if (!vehicle || !vehicle.dailyScores) return total;
            return total + vehicle.dailyScores.filter(score => score > 0).length;
        }, 0);
        const averageScore = totalWorkingDays > 0 ? (totalScore / totalWorkingDays).toFixed(1) : '0.0';
        ws.getCell(`${averageCol}${currentRow}`).value = averageScore;
        ws.getCell(`${averageCol}${currentRow}`).font = { bold: true };
        ws.getCell(`${averageCol}${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${averageCol}${currentRow}`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF06B050' } // สี #06b050
        };
        ws.getCell(`${averageCol}${currentRow}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`${averageCol}${currentRow}`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getRow(currentRow).height = 20;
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
    const lastColumnIndex = 3 + dayCount + 1; // คอลัมน์สุดท้าย (A,B,C + วันที่ + 2 คอลัมน์สรุป)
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
    const filename = `รายงานคะแนนการประเมินของฝ่ายบริหารบำรุงรักษา ประจำเดือน_${meta.monthYear || 'unknown'}.xlsx`;
    downloadBlob(buffer, filename);
}
