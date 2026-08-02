import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
dayjs.extend(duration);

/* ---------------- helper : parse TH / ISO ---------------- */
function toDayjs(dateStr?: string | null) {
    if (!dateStr) return null;

    // รูป dd/MM/BBBB HH:mm (พ.ศ.)
    if (dateStr.includes('/')) {
        const [dmy, time = '00:00'] = dateStr.split(' ');
        const [d, m, yBE] = dmy.split('/').map(Number);
        const yAD = yBE - 543;
        return dayjs(
            `${yAD}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}T${time}`
        );
    }

    // ISO / YYYY-MM-DD HH:mm:ss
    return dayjs(dateStr);
}

/* ---------------- main ---------------- */
export interface RepairRow {
    assigned_date?: string;           // เวลารับงาน
    finish_date?: string | null;      // จบงานจริง
    reqClose_date?: string | null;    // ขอปิดงาน
    suspend_startdate?: string | null;// เวลาพัก (ถ้ามี)
    is_use_datenow?: 0 | 1;           // 1 = นับเวลาปัจจุบัน
    diff_time?: number | null;        // นาที หรือ วินาทีสะสม
    estimate_date?: string | null;    // กำหนดเสร็จ
    have_lunch?: number | string | null; // เวลาพักเที่ยง (ชั่วโมง) — ถ้ามีค่า ให้หักออกจากระยะเวลาซ่อมด้วย
}

export function calculateElapsedTimeWithOverdue(row: RepairRow): {
    label: string;
    isOverdue: boolean;
} {
    const start = toDayjs(row.assigned_date);
    if (!start?.isValid()) return { label: '-', isOverdue: false };

    // เวลา "จบงานจริง" (สำหรับตรวจ overdue)
    const endActual = toDayjs(row.finish_date) || toDayjs(row.reqClose_date);

    // เลือกปลายทางพื้นฐาน (กรณียังไม่จบ ให้ใช้ now หรือเวลาพักตามเงื่อนไขเดิม)
    let endOverdue: dayjs.Dayjs | null =
        endActual ||
        (row.suspend_startdate && row.is_use_datenow === 0 ? toDayjs(row.suspend_startdate) : null) ||
        (row.is_use_datenow ? dayjs() : null);

    if (!endOverdue?.isValid()) return { label: '-', isOverdue: false };

    // ปลายทางที่ใช้ "คำนวณระยะเวลาสำหรับแสดงผล"
    let endElapsed = endOverdue;

    // เฉพาะเคสที่เวลาเสร็จจริง == เวลาเริ่ม ให้ใช้ estimate_date แทน (ถ้ามีและอยู่หลัง start)
    const est = toDayjs(row.estimate_date);
    if (endActual && start.isSame(endActual) && est?.isValid() && est.isAfter(start)) {
        endElapsed = est;
    }

    // คำนวณเวลาทำงานจริง
    const workedMin = endElapsed.diff(start, 'minute');

    // แปลความหมาย diff_time เป็นนาที (ถ้าดูเหมือนส่งมาเป็นวินาที)
    let diffMin = row.diff_time ?? 0;
    if (diffMin > workedMin && diffMin < workedMin * 60) {
        diffMin = diffMin / 60;
    }

    // have_lunch เก็บเป็น "ชั่วโมง" (ตรงกับที่ backend หัก work_time_total -= have_lunch * 60)
    // ถ้ามีค่า ให้หักออกจากระยะเวลาซ่อมด้วยเช่นกัน
    const lunchMin = row.have_lunch ? Number(row.have_lunch) * 60 : 0;

    const totalMin = Math.max(0, workedMin - diffMin - lunchMin);
    const dur = dayjs.duration(totalMin, 'minute');

    const label =
        `${Math.floor(dur.asDays())} วัน ` +
        `${dur.hours().toString().padStart(2, '0')} ชม. ` +
        `${dur.minutes().toString().padStart(2, '0')} นาที`;

    // 🔒 การเช็ค overdue ยังอิง "เวลาจริง" (endOverdue ที่ไม่ถูก override)
    const isOverdue = est?.isValid() ? endOverdue.isAfter(est) : false;

    return { label, isOverdue };
}

// import dayjs from 'dayjs';
// import duration from 'dayjs/plugin/duration';
// dayjs.extend(duration);

// function toDayjs(dateStr?: string | null) {
//     if (!dateStr) return null;

//     // รูป dd/MM/BBBB HH:mm (พ.ศ.)
//     if (dateStr.includes('/')) {
//         const [dmy, time = '00:00'] = dateStr.split(' ');
//         const [d, m, yBE] = dmy.split('/').map(Number);
//         const yAD = yBE - 543;
//         return dayjs(`${yAD}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}T${time}`);
//     }

//     return dayjs(dateStr);
// }

// export interface RepairRow {
//     assigned_date?: string;          // เวลารับงาน
//     finish_date?: string | null;     // จบงานจริง
//     reqClose_date?: string | null;   // ขอปิดงาน
//     suspend_startdate?: string | null;// เวลาพัก (ถ้ามี)
//     is_use_datenow?: 0 | 1;          // 1 = นับเวลาปัจจุบัน
//     diff_time?: number | null;       // นาที หรือ วินาทีสะสม
//     estimate_date?: string | null;   // กำหนดเสร็จ
// }

// export function calculateElapsedTimeWithOverdue(row: RepairRow): {
//     label: string;
//     isOverdue: boolean;
// } {
//     const start = toDayjs(row.assigned_date);
//     if (!start?.isValid()) return { label: '-', isOverdue: false };

//     /* 1️⃣ เลือก end ตามลำดับความสำคัญ */
//     let end: dayjs.Dayjs | null = null;
//     if (row.finish_date) {
//         end = toDayjs(row.finish_date);
//     } else if (row.reqClose_date) {
//         end = toDayjs(row.reqClose_date);
//     } else if (row.suspend_startdate && row.is_use_datenow === 0) {
//         end = toDayjs(row.suspend_startdate);
//     } else if (row.is_use_datenow) {
//         end = dayjs();
//     }

//     if (!end?.isValid()) return { label: '-', isOverdue: false };

//     /* 2️⃣ ปรับ diff_time ให้เป็น “นาที” */
//     const workedMin = end.diff(start, 'minute');
//     let diffMin = row.diff_time ?? 0;

//     // ถ้า diffMin > workedMin อย่างมีนัยและยังไม่ถึงเท่า workedMin*60 → สันนิษฐานเป็นวินาที
//     if (diffMin > workedMin && diffMin < workedMin * 60) {
//         diffMin = diffMin / 60;
//     }

//     /* 3️⃣ คำนวณเวลาทำงานจริง (กันค่าติดลบ) */
//     const totalMin = Math.max(0, workedMin - diffMin);
//     const dur = dayjs.duration(totalMin, 'minute');

//     const label =
//         `${Math.floor(dur.asDays())} วัน ` +
//         `${dur.hours().toString().padStart(2, '0')} ชม. ` +
//         `${dur.minutes().toString().padStart(2, '0')} นาที`;

//     /* 4️⃣ ตรวจสอบ overdue */
//     const est = toDayjs(row.estimate_date);
//     const isOverdue = est?.isValid() ? end.isAfter(est) : false;

//     return { label, isOverdue };
// }