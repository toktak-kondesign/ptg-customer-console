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
  // แปลง string เป็น Date object ถ้าจำเป็น
  const dateObj: Date = typeof date === 'string' ? new Date(date) : date;
  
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
  // แปลง string เป็น Date object ถ้าจำเป็น
  const dateObj: Date = typeof date === 'string' ? new Date(date) : date;
  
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