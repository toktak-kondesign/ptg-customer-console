/**
 * Converts minutes to Thai time format
 * @param minutes - Number of minutes to convert
 * @returns Formatted time string in Thai format
 */
export function formatMinutesToThaiTime(minutes: number | string | null | undefined): string {
    // Handle null, undefined, or empty values
    if (minutes === null || minutes === undefined || minutes === '') {
        return '-';
    }

    // Convert to number, handling string inputs
    const numMinutes = typeof minutes === 'string'
        ? parseFloat(minutes.replace(',', ''))
        : Number(minutes);

    // Check if it's a valid number and greater than 0
    if (isNaN(numMinutes) || numMinutes <= 0) {
        return '-';
    }

    // Calculate days, hours, and remaining minutes
    const days = Math.floor(numMinutes / (24 * 60));
    const remainingMinutesAfterDays = numMinutes % (24 * 60);
    const hours = Math.floor(remainingMinutesAfterDays / 60);
    const remainingMinutes = Math.floor(remainingMinutesAfterDays % 60);

    // Build the formatted string based on what values exist
    const parts: string[] = [];

    if (days > 0) {
        parts.push(`${days}วัน`);
    }

    if (hours > 0) {
        parts.push(`${hours}ชม.`);
    }

    if (remainingMinutes > 0) {
        parts.push(`${remainingMinutes}น.`);
    }

    // If no parts were added (shouldn't happen with our validation), return '-'
    if (parts.length === 0) {
        return '-';
    }

    return parts.join(' ');
}
