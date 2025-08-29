export const formatDateThai = (date: Date | string): string => {
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false, // ใช้รูปแบบ 24 ชั่วโมง
  };

  const formatter = new Intl.DateTimeFormat("th-TH", options);

  if (typeof date === "string") {
    return formatter.format(new Date(date));
  }
  return formatter.format(date);
};

export const formatDateTime = (date: Date | string): string => {
  let dateObj: Date;
  let hasTimeComponent = false;
  
  if (!date) {
    return 'Invalid Date';
  }
  
  // Check if the input is a string and has the Thai Buddhist date format (DD/MM/YYYY HH:MM)
  if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}$/)) {
    // Parse Thai Buddhist date format (DD/MM/YYYY HH:MM)
    const [datePart, timePart] = date.split(' ');
    const [day, month, buddhistYear] = datePart.split('/');
    const [hour, minute] = timePart.split(':');
    
    // Convert Buddhist year to Gregorian year (subtract 543)
    const gregorianYear = parseInt(buddhistYear) - 543;
    
    // Create a new Date object with Gregorian date
    dateObj = new Date(
      gregorianYear,
      parseInt(month) - 1,  // Months are 0-indexed in JavaScript
      parseInt(day),
      parseInt(hour),
      parseInt(minute)
    );
    hasTimeComponent = true;
  } 
  // Handle date-only format (DD/MM/YYYY)
  else if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
    const [day, month, buddhistYear] = date.split('/');
    
    // Convert Buddhist year to Gregorian year (subtract 543)
    const gregorianYear = parseInt(buddhistYear) - 543;
    
    // Create a new Date object with Gregorian date
    dateObj = new Date(
      gregorianYear,
      parseInt(month) - 1,  // Months are 0-indexed in JavaScript
      parseInt(day)
    );
    hasTimeComponent = false;
  } else {
    // Handle regular date objects or other string formats
    dateObj = typeof date === 'string' ? new Date(date) : date;
    
    // Check if the string date has time component
    if (typeof date === 'string') {
      // For ISO format dates like '2025-08-29T13:25:00'
      hasTimeComponent = date.includes('T') || date.includes(' ') && date.includes(':');
    } else {
      // For Date objects, check if hours/minutes are not zero
      hasTimeComponent = date.getHours() !== 0 || date.getMinutes() !== 0;
    }
  }
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }
  
  // 31 พฤษภาคม 2568 เวลา 14:49:25
  // กำหนดตัวเลือกสำหรับการจัดรูปแบบวันที่ (วันและเดือน)
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
  };
  const formattedDate: string = dateObj.toLocaleDateString(
    "th-TH",
    dateOptions
  );

  // คำนวณปีพุทธศักราชโดยการเพิ่ม 543 เข้าไปในปีคริสต์ศักราช
  const buddhistYear: number = dateObj.getFullYear() + 543;
  
  // Return date-only format if original input had no time component
  if (!hasTimeComponent) {
    return `${formattedDate} ${buddhistYear}`;
  }

  // กำหนดตัวเลือกสำหรับการจัดรูปแบบเวลา (ชั่วโมง นาที วินาที)
  // 'hourCycle: 'h23'' ใช้สำหรับรูปแบบ 24 ชั่วโมง
  const timeOptions: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  };
  const formattedTime: string = dateObj.toLocaleTimeString(
    "th-TH",
    timeOptions
  );

  // รวมส่วนประกอบทั้งหมดเข้าด้วยกันเป็นสตริงเดียว
  return `${formattedDate} ${buddhistYear} เวลา ${formattedTime}`;
};


export const formatDate = (date: Date | string): string => {
  let dateObj: Date;
  
  // Check if the input is a string and has the Thai Buddhist date format (DD/MM/YYYY HH:MM)
  if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}$/)) {
    // Parse Thai Buddhist date format (DD/MM/YYYY HH:MM)
    const [datePart, timePart] = date.split(' ');
    const [day, month, buddhistYear] = datePart.split('/');
    const [hour, minute] = timePart.split(':');
    
    // Convert Buddhist year to Gregorian year (subtract 543)
    const gregorianYear = parseInt(buddhistYear) - 543;
    
    // Create a new Date object with Gregorian date
    dateObj = new Date(
      gregorianYear,
      parseInt(month) - 1,  // Months are 0-indexed in JavaScript
      parseInt(day),
      parseInt(hour),
      parseInt(minute)
    );
  } else if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
    // Parse Thai Buddhist date format without time (DD/MM/YYYY)
    const [day, month, buddhistYear] = date.split('/');
    
    // Convert Buddhist year to Gregorian year (subtract 543)
    const gregorianYear = parseInt(buddhistYear) - 543;
    
    // Create a new Date object with Gregorian date
    dateObj = new Date(
      gregorianYear,
      parseInt(month) - 1,  // Months are 0-indexed in JavaScript
      parseInt(day)
    );
  } else {
    // Handle regular date objects or other string formats
    dateObj = typeof date === 'string' ? new Date(date) : date;
  }
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }
  
  // 31 พฤษภาคม 2568 เวลา 14:49:25
  // กำหนดตัวเลือกสำหรับการจัดรูปแบบวันที่ (วันและเดือน)
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
  };
  const formattedDate: string = dateObj.toLocaleDateString(
    "th-TH",
    dateOptions
  );

  // คำนวณปีพุทธศักราชโดยการเพิ่ม 543 เข้าไปในปีคริสต์ศักราช
  const buddhistYear: number = dateObj.getFullYear() + 543;

  // รวมส่วนประกอบทั้งหมดเข้าด้วยกันเป็นสตริงเดียว
  return `${formattedDate} ${buddhistYear}`;
};