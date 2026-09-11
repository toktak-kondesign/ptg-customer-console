// Function to format date to Thai format with full month name
export const formatThaiDateWithFullMonth = (dateString: string | null | undefined): string | undefined => {
    if (!dateString) return undefined;

    try {
        let dateObj: Date;
        let hour: string;
        let minute: string;

        // Parse Thai Buddhist date format (DD/MM/YYYY HH:MM)
        if (dateString.match(/^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}$/)) {
            const [datePart, timePart] = dateString.split(' ');
            const [day, month, buddhistYear] = datePart.split('/');
            [hour, minute] = timePart.split(':');

            // Convert Buddhist year to Gregorian year (subtract 543)
            const gregorianYear = parseInt(buddhistYear) - 543;

            // Create a new Date object
            dateObj = new Date(
                gregorianYear,
                parseInt(month) - 1,  // Months are 0-indexed in JavaScript
                parseInt(day),
                parseInt(hour),
                parseInt(minute)
            );
        }
        // Parse ISO date format (YYYY-MM-DD HH:mm:ss.sss)
        else if (dateString.match(/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}/)) {
            dateObj = new Date(dateString);
            hour = dateObj.getHours().toString().padStart(2, '0');
            minute = dateObj.getMinutes().toString().padStart(2, '0');
        }
        else {
            return dateString; // Return original if format doesn't match
        }

        // Check if date is valid
        if (isNaN(dateObj.getTime())) {
            return dateString;
        }

        // Thai month full names
        const monthFullNames = [
            'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
            'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
        ];

        const dayNum = dateObj.getDate();
        const monthIndex = dateObj.getMonth();
        const buddhistYearFormatted = dateObj.getFullYear() + 543;

        return `${dayNum} ${monthFullNames[monthIndex]} ${buddhistYearFormatted} เวลา ${hour}:${minute}`;
    } catch (error) {
        console.error('Error formatting date:', error);
        return dateString;
    }
};
export const formatDateTimeThai = (dateString: string): string => {
    if (!dateString) return '';

    // Check if the input is a string that starts with Thai Buddhist date format (DD/MM/YYYY)
    const match = dateString.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s(\d{2}):(\d{2}))?/);
    if (match) {
        const [, day, month, year, hour, minute] = match;
        if (hour && minute) {
            return `${day}/${month}/${year} ${hour}:${minute} น.`;
        }
        return `${day}/${month}/${year}`;
    }

    // Default to fallback for ISO or other standard formats
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear() + 543; // Convert to Buddhist year

    const hasTimeComponent = dateString.length > 10 && /[T\s]/.test(dateString.slice(10));

    if (!hasTimeComponent) {
        return `${day}/${month}/${year}`;
    }

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes} น.`;
};

export const formatDateThai = (dateString: string): string => {
    if (!dateString) return '';

    // Check if the input is a string that starts with Thai Buddhist date format (DD/MM/YYYY)
    const match = dateString.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (match) {
        const [, day, month, year] = match;
        return `${day}/${month}/${year}`;
    }

    // Default to fallback for ISO or other standard formats
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        // if original was DD/MM/YYYY HH:mm return just DD/MM/YYYY
        return dateString.split(' ')[0];
    }

    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear() + 543; // Convert to Buddhist year

    return `${day}/${month}/${year}`;
};

export const formatDateTimeThaiUTC = (dateString: string): string => {
    if (!dateString) return '';

    const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?/);
    if (!match) return formatDateTimeThai(dateString);

    const [, year, month, day, hours, minutes] = match;
    const buddhistYear = parseInt(year, 10) + 543;

    return `${day}/${month}/${buddhistYear} ${hours}:${minutes} น.`;
};

// Function to format date to Thai format with abbreviated month
export const formatThaiDateWithAbbreviation = (dateString: string | null | undefined): string | undefined => {
    if (!dateString) return undefined;

    try {
        let dateObj: Date;
        let hour: string;
        let minute: string;

        // Parse Thai Buddhist date format (DD/MM/YYYY HH:MM)
        if (dateString.match(/^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}$/)) {
            const [datePart, timePart] = dateString.split(' ');
            const [day, month, buddhistYear] = datePart.split('/');
            [hour, minute] = timePart.split(':');

            // Convert Buddhist year to Gregorian year (subtract 543)
            const gregorianYear = parseInt(buddhistYear) - 543;

            // Create a new Date object
            dateObj = new Date(
                gregorianYear,
                parseInt(month) - 1,  // Months are 0-indexed in JavaScript
                parseInt(day),
                parseInt(hour),
                parseInt(minute)
            );
        }
        // Parse ISO date format (YYYY-MM-DD HH:mm:ss.sss)
        else if (dateString.match(/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}/)) {
            dateObj = new Date(dateString);
            hour = dateObj.getHours().toString().padStart(2, '0');
            minute = dateObj.getMinutes().toString().padStart(2, '0');
        }
        else {
            return dateString; // Return original if format doesn't match
        }

        // Check if date is valid
        if (isNaN(dateObj.getTime())) {
            return dateString;
        }

        // Thai month abbreviations
        const monthAbbreviations = [
            'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
            'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
        ];

        const dayNum = dateObj.getDate();
        const monthIndex = dateObj.getMonth();
        const buddhistYearFormatted = dateObj.getFullYear() + 543;

        return `${dayNum} ${monthAbbreviations[monthIndex]} ${buddhistYearFormatted} ${hour}:${minute} น.`;
    } catch (error) {
        console.error('Error formatting date:', error);
        return dateString;
    }
};