import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
dayjs.extend(duration);

// แปลงวันที่ พ.ศ. → ค.ศ.
function convertThaiDateToISO(thaiDateStr: string): string {
    const parts = thaiDateStr.split(' ');
    const [day, month, buddhistYear] = parts[0].split('/').map(Number);
    const time = parts[1] || '00:00';
    const christianYear = buddhistYear - 543;
    return `${christianYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}T${time}`;
}

// ฟังก์ชันหลัก
export function calculateElapsedTimeWithOverdue(row: any): {
    label: string;
    isOverdue: boolean;
} {
    let start = row.assigned_date
        ? dayjs(convertThaiDateToISO(row.assigned_date))
        : null;

    let end = row.finish_date
        ? dayjs(convertThaiDateToISO(row.finish_date))
        : row.is_use_datenow
            ? dayjs()
            : null;

    if (!start?.isValid() || !end?.isValid()) {
        return { label: '-', isOverdue: false };
    }

    const totalMinutes = end.diff(start, 'minute') - (row.diff_time || 0);
    const dur = dayjs.duration(totalMinutes, 'minutes');

    const days = Math.floor(dur.asDays());
    const hours = dur.hours().toString().padStart(2, '0');
    const minutes = dur.minutes().toString().padStart(2, '0');

    const label = `${days} วัน ${hours} ชม. ${minutes} นาที`;

    const estimateDate = row.estimate_date
        ? dayjs(convertThaiDateToISO(row.estimate_date))
        : null;

    const isOverdue = estimateDate?.isValid()
        ? end.isAfter(estimateDate)
        : false;

    return { label, isOverdue };
}