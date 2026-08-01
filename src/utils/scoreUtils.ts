/**
 * Utility functions for score calculation in repair service records
 */
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
dayjs.extend(customParseFormat);

// คะแนนที่กำหนดตามระดับเวลาประมาณการ
export const POINT_LABELS = ['1', '2', '3', '5', '10', '15', '20'];

// ป้ายกำกับเวลาตามระดับ
export const HOUR_LABELS = ['<1', '1', '2', '4', '8', '12', '16'];

/**
 * คำนวณดัชนีคอลัมน์จากเวลาประมาณการ
 * @param estimate_work_time เวลาประมาณการ (ชั่วโมง)
 * @returns ดัชนีคอลัมน์ (1-7) หรือ 0 ถ้าไม่ถูกต้อง
 */
export function getEstimateHourColumnIndex(estimate_work_time: number): number {
    if (estimate_work_time < 1) return 1; // <1
    if (estimate_work_time < 2) return 2; // 1
    if (estimate_work_time < 4) return 3; // 2
    if (estimate_work_time < 8) return 4; // 4
    if (estimate_work_time < 12) return 5; // 8
    if (estimate_work_time < 16) return 6; // 12
    if (estimate_work_time < 24) return 7; // 16
    return 0;
}

/**
 * คำนวณคะแนนที่ได้จากเวลาประมาณการและสถานะการทำงาน
 * @param estimate_work_time เวลาประมาณการ (ชั่วโมง)
 * @param isFinished สถานะการทำงานเสร็จสิ้น
 * @returns คะแนนที่ได้ (string) หรือค่าว่างถ้ายังไม่เสร็จ
 */
export function calculateScore(estimate_work_time: number, isFinished: boolean): string {
    const colIdx1based = getEstimateHourColumnIndex(estimate_work_time);
    const selIdx0 = Math.max(0, colIdx1based - 1);
    return isFinished && colIdx1based > 0 ? POINT_LABELS[selIdx0] : '';
}
export function calculateScoreNotisFinished(estimate_work_time: number): string {
    const colIdx1based = getEstimateHourColumnIndex(estimate_work_time);
    const selIdx0 = Math.max(0, colIdx1based - 1);
    return colIdx1based > 0 ? POINT_LABELS[selIdx0] : '';
}
/**
 * คำนวณคะแนนที่ได้จากข้อมูล assignList
 * @param assignList ข้อมูลการมอบหมายงาน
 * @returns คะแนนที่ได้ (string) หรือค่าว่างถ้ายังไม่เสร็จ
 */
export function calculateScoreFromAssignList(assignList: any): string {
    const estimate_work_time = assignList?.estimate_work_time || 0;
    const isFinished = Boolean(assignList?.finish_date);
    return calculateScore(estimate_work_time, isFinished);
}

/**
 * ตรวจสอบว่าควรแสดงเครื่องหมายวงกลมสำหรับเวลาหรือคะแนน
 * @param estimate_work_time เวลาประมาณการ (ชั่วโมง)
 * @param isFinished สถานะการทำงานเสร็จสิ้น
 * @returns object ที่มี showHourMark และ showPointMark
 */
export function getMarkVisibility(estimate_work_time: number, isFinished: boolean) {
    const colIdx1based = getEstimateHourColumnIndex(estimate_work_time);
    const showHourMark = colIdx1based > 0;
    const showPointMark = isFinished && colIdx1based > 0;

    return {
        showHourMark,
        showPointMark,
        colIdx1based,
        selIdx0: Math.max(0, colIdx1based - 1)
    };
}

/**
 * ดึงข้อมูลทั้งหมดที่จำเป็นสำหรับการแสดงผลตารางคะแนน
 * @param assignList ข้อมูลการมอบหมายงาน
 * @returns object ที่มีข้อมูลครบถ้วนสำหรับการแสดงผล
 */
export function getScoreDisplayData(assignList: any) {
    const estimate_work_time = assignList?.estimate_work_time || 0;
    const isFinished = Boolean(assignList?.finish_date);

    const { showHourMark, showPointMark, colIdx1based, selIdx0 } = getMarkVisibility(estimate_work_time, isFinished);
    const earnedPoint = calculateScore(estimate_work_time, isFinished);

    return {
        estimate_work_time,
        isFinished,
        showHourMark,
        showPointMark,
        colIdx1based,
        selIdx0,
        earnedPoint,
        pointLabels: POINT_LABELS,
        hourLabels: HOUR_LABELS
    };
}

/**
 * คำนวณคะแนนจากเวลาที่ใช้จริง (นาที)
 * - ปัดเศษแบบ Math.round: >= 30 นาที ปัดขึ้น, < 30 นาที ปัดลง
 * - อย่างน้อย 1 คะแนน เมื่อเวลามากกว่า 0
 */
export function calculateEarnedPointFromTotalMinutes(totalMinutes: number): number {
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return 0;
    return Math.max(1, Math.round(totalMinutes / 60));
}

/**
 * Parse วันที่/เวลา รูปแบบ พ.ศ. (DD/MM/BBBB HH:mm[:ss]) หรือ ISO (YYYY-MM-DD HH:mm[:ss])
 * รองรับทั้งกรณีมี/ไม่มี "น." ต่อท้าย
 */
export function parseThaiBuddhistOrIsoDateTime(input?: string) {
    if (!input) return dayjs(NaN);
    const clean = String(input).replace('น.', '').trim();

    // "DD/MM/BBBB" หรือ "DD/MM/BBBB HH:mm[:ss]"
    const be = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (be) {
        const [, dd, MM, buddhistYear, hh = '00', mm = '00', ss] = be;
        const yyyy = String(parseInt(buddhistYear, 10) - 543);
        const formatted = `${dd}/${MM}/${yyyy} ${hh}:${mm}${ss ? `:${ss}` : ''}`;
        return dayjs(formatted, ss ? 'DD/MM/YYYY HH:mm:ss' : 'DD/MM/YYYY HH:mm', true);
    }

    // "YYYY-MM-DD" หรือ "YYYY-MM-DD HH:mm[:ss]"
    const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (iso) {
        return dayjs(clean, clean.length === 19 ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD HH:mm', true);
    }

    return dayjs(clean);
}

/**
 * คำนวณคะแนนจากช่วงวันที่ (assigned_date → endDate)
 * - ใช้ตรรกะเดียวกับ PrintModal_V2 เพื่อให้ค่าตรงกันทุกหน้า
 * - endDate ปกติคือ estimate_date ของงาน (สามารถ override ได้ถ้าต้องการ)
 * - lunchHours: เวลาพักเที่ยง (ชั่วโมง) จาก assignList.have_lunch ถ้ามีค่า จะถูกหักออกจาก
 *   เวลาที่ใช้คำนวณคะแนนด้วย (ไม่นับเวลาพักเที่ยงเป็นเวลาทำงาน) ไม่ระบุ = ไม่หัก (พฤติกรรมเดิม)
 */
export function calculateScoreFromAssignDates(
    startStr?: string,
    endStr?: string,
    lunchHours?: number | string | null,
): number {
    const startDt = parseThaiBuddhistOrIsoDateTime(startStr);
    const endDt = parseThaiBuddhistOrIsoDateTime(endStr);
    const hasValidRange = startDt.isValid() && endDt.isValid() && endDt.diff(startDt, 'minute') >= 0;
    const totalMinutes = hasValidRange ? endDt.diff(startDt, 'minute') : 0;
    const lunchMinutes = lunchHours ? Number(lunchHours) * 60 : 0;
    const netMinutes = Math.max(0, totalMinutes - lunchMinutes);
    return calculateEarnedPointFromTotalMinutes(netMinutes);
}
