---
name: PTG PMS (Phatong Management System)
description: ระบบบริหารจัดการงานซ่อมบำรุง อาคารและงานก่อสร้าง เครือบริษัทผาทองกรุ๊ป
colors:
  primary: "#3641f5"
  primary-hover: "#2a31d8"
  primary-light: "#465fff"
  secondary: "#f79009"
  secondary-hover: "#dc6803"
  neutral-bg: "#ffffff"
  neutral-surface: "#f9fafb"
  neutral-muted-surface: "#f2f4f7"
  neutral-border: "#e4e7ec"
  neutral-border-input: "#d0d5dd"
  neutral-text: "#101828"
  neutral-muted: "#667085"
  dark-bg: "#101828"
  dark-surface: "#1d2939"
  dark-border: "#344054"
  semantic:
    success: "#12b76a"
    success-bg: "#ecfdf3"
    warning: "#f79009"
    warning-bg: "#fffaeb"
    error: "#f04438"
    error-bg: "#fef3f2"
    info: "#0ba5ec"
    info-bg: "#f0f9ff"
    assign: "#fb6514"
    assign-bg: "#fff6ed"
typography:
  display:
    fontFamily: "Outfit, Sarabun, sans-serif"
    fontSize: "clamp(2rem, 3.5vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Sarabun, Outfit, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Sarabun, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Sarabun, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary-light}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
  button-secondary:
    backgroundColor: "#ffffff"
    textColor: "{colors.neutral-text}"
    borderColor: "{colors.neutral-border-input}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
---

# Design System: PTG PMS (Phatong Management System)

> **Creative North Star: "The Operational Pillar of Phatong" (เสาหลักงานปฏิบัติการและงานช่างแห่งผาทอง)**  
> ระบบบริหารจัดการงานซ่อมบำรุงและงานก่อสร้าง ผาทองกรุ๊ป ถูกออกแบบเพื่อเป็นระบบปฏิบัติการกลางสำหรับทีมช่าง, วิศวกร, ผู้จัดการฝ่าย, ผู้จัดการฝ่ายอำนวยการ และกรรมการผู้จัดการ (MD) เน้นความแม่นยำของข้อมูลแบบเรียลไทม์ ความปลอดภัยในการดำเนินงาน การจัดการโครงสร้าง BOQ แบบลำดับชั้น (Parent-Child) และขั้นตอนการอนุมัติหลายระดับ (Multi-step Approval Workflow) ที่โปร่งใส รวดเร็ว และตรวจสอบย้อนกลับได้เสมอ

---

## 1. Core Principles & UX Philosophy

1. **High Information Density with Visual Breathing Room**:
   ระบบบริหารงานช่างและโครงการต้องรองรับตารางข้อมูลขนาดใหญ่ (DataTables), อะไหล่, พิกัด GPS, การชั่งน้ำหนัก และรายการ BOQ หลายร้อยแถว ข้อมูลต้องจัดวางกระชับ ชิดขอบพอดี มีเส้นขอบแบ่งสัดส่วนชัดเจน ไม่กินพื้นที่หน้าจอเปล่าประโยชน์
2. **Action-Oriented Workflow Transparency**:
   ทุกสถานะของใบแจ้งซ่อมและ BOQ ต้องสามารถระบุได้ทันทีว่า "อยู่ที่ใคร" และ "ต้องทำอะไรต่อ" (เช่น *รอมอบหมายงานช่าง*, *รอตรวจสอบ BOQ*, *รอ MD อนุมัติ*) โดยมีสีและป้ายกำกับ (Badge) สื่อความหมายเฉพาะทาง
3. **Flat & High-Contrast by Default**:
   หลีกเลี่ยงลูกเล่น Gradient และเงาที่ฟุ้งกระจายจนรบกวนการอ่านค่า ให้ใช้เส้นขอบคมชัด 1px (`#e4e7ec` หรือ `#d0d5dd`) และพื้นหลังเรียบ (Solid) เป็นหลัก
4. **Desktop Efficiency & Mobile Responsiveness**:
   - **Desktop**: ขยายประสิทธิภาพสูงสุดด้วย Sticky Action Column ด้านขวาของตาราง, Drawer/Modal แบบฟอร์มลอย และการป้อนข้อมูลด้วยคีย์บอร์ดที่ลื่นไหล
   - **Mobile (LIFF / Progressive Web)**: ใช้งานสะดวกสำหรับช่างหน้างานและผู้ขับขี่ด้วย Touch Target ไม่ต่ำกว่า 44px, ปุ่มกดขนาดใหญ่, การอัปโหลดรูปภาพหน้างาน และการสแกนรหัสอุปกรณ์

---

## 2. Color Palette & Semantic System

ระบบสีอ้างอิงจากโครงสร้าง Tailwind CSS V4 ใน [globals.css](file:///Users/dongkub/Works/PTG-Project/pms_services/src/app/globals.css) โดยปรับให้สอดคล้องกับอัตลักษณ์ของผาทองกรุ๊ป

### 2.1 Primary & Brand Colors
- **PTG Brand 600** (`#3641f5`): สีน้ำเงินเอกลักษณ์หลักของผาทองกรุ๊ป ใช้กับแถบเมนูหลัก, จุดเน้นสำคัญ, ไอคอน และสถานะแอคทีฟ
- **Brand 500** (`#465fff`): สีปุ่มกดหลัก (Primary Button), ลิงก์ที่โต้ตอบได้ และกรอบ Focus Ring
- **Brand 700** (`#2a31d8`): สี Hover ของปุ่มหลัก และส่วนหัวตารางที่เน้นย้ำพิเศษ
- **Brand Tint 25-100** (`#f2f7ff` - `#dde9ff`): พื้นหลังแถวที่ถูกเลือก (Selected Row), ไฮไลต์ข้อความ และ Badge หมวดหมู่

### 2.2 Functional & Status Colors (Service Badges)
การสื่อสารสถานะใน [`StatusServiceBadge`](file:///Users/dongkub/Works/PTG-Project/pms_services/src/components/ui/badges/StatusServiceBadge.tsx) และกระบวนการของระบบ:

| กลุ่มสถานะ | โทนสี | Class (Light / Dark) | ตัวอย่างสถานะ |
|---|---|---|---|
| **Success (สำเร็จ/อนุมัติ)** | Green | `bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300` | ดำเนินการเสร็จแล้ว, ส่งงานแล้ว, อนุมัติแล้ว, เสร็จสมบูรณ์ |
| **Pending Approval (รออนุมัติ/ตรวจ)** | Amber/Yellow | `bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300` | รออนุมัติเปิดใบแจ้งซ่อม, รอ ผจก.ฝ่ายอนุมัติ, รอ MD อนุมัติ BOQ |
| **Assignment (รอมอบหมาย/จัดสรร)** | Orange | `bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300` | รอมอบหมายงานช่าง, รอมอบหมายงาน |
| **In Progress (กำลังดำเนินการ)** | Blue | `bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300` | อยู่ระหว่างดำเนินการ, สร้างเอกสาร |
| **Working / Check-in** | Yellow-Amber | `bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300` | Check in เข้างาน, เข้าทำงานแล้ว |
| **External (ส่งซ่อมภายนอก)** | Teal / Yellow | `bg-teal-100 text-teal-800` / `bg-yellow-100 text-yellow-800` | ส่งซ่อมภายนอก, รออนุมัติส่งซ่อมภายนอก MD |
| **Danger / Rejected (ระงับ/ยกเลิก)** | Red | `bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300` | พักใบงาน, ไม่อนุมัติ, ยกเลิก, คืนงาน, ส่งกลับ |
| **Draft / Inactive (ฉบับร่าง)** | Gray | `bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300` | บันทึกร่าง |

### 2.3 Neutrals & Surfaces
- **Light Theme**:
  - Main Background: `#ffffff`
  - Canvas / Page Surface: `#f9fafb` (`gray-50`)
  - Sub-surface / Table Alternate: `#f2f4f7` (`gray-100`)
  - Card & Divider Borders: `#e4e7ec` (`gray-200`)
  - Input Borders: `#d0d5dd` (`gray-300`)
  - Secondary Text: `#344054` (`gray-700`)
  - Headings & Primary Text: `#101828` (`gray-900`)
- **Dark Theme**:
  - Body Background: `#111827` / `#101828`
  - Card & Container Surface: `#1f2937` (`gray-800`)
  - Elevated / Popover Surface: `#1d2939`
  - Dark Borders: `#374151` (`gray-700`)
  - Dark Muted Text: `#98a2b3` (`gray-400`)
  - Dark Primary Text: `#f9fafb` (`gray-50`)

---

## 3. Typography Hierarchy

ระบบจัดสรรฟอนต์แบบผสมผสาน (Hybrid Typography):
- **ภาษาไทย (หลัก)**: [Sarabun](file:///Users/dongkub/Works/PTG-Project/pms_services/src/app/layout.tsx) นำเข้าผ่าน Google Fonts เพื่อความชัดเจน อ่านง่าย เป็นมาตรฐานเอกสารทางการระดับองค์กร
- **ภาษาอังกฤษ & ตัวเลขอารบิก (Numeric / Metric)**: [Outfit](file:///Users/dongkub/Works/PTG-Project/pms_services/src/app/globals.css) ฟอนต์สไตล์เรขาคณิต สำหรับตัวเลขบนหน้า Dashboard, BOQ Total, ป้ายทะเบียน และรหัสงาน

### Scale & Hierarchy Table
| Token | ขนาด (Size) | Line Height | Weight | การใช้งาน |
|---|---|---|---|---|
| `display-2xl` | 72px | 90px | Bold (700) | ตัวเลขชั่งน้ำหนักใหญ่พิเศษ (Weight Bridge Display) |
| `title-lg` | 30px - 36px | 38px - 44px | SemiBold (600) | สรุปยอดรวมระดับ Dashboard, หัวข้อสถิติหลัก |
| `title-md` | 20px - 24px | 28px - 30px | SemiBold (600) | หัวข้อหน้า (Page Title), ชื่อโครงการ, เลขที่ใบแจ้งซ่อม |
| `title-sm` | 16px - 18px | 24px - 26px | Medium (500) / SemiBold | หัวข้อการ์ด (Card Header), Section Title ของแบบฟอร์ม |
| `body-md` | 14px | 20px - 22px | Regular (400) | ข้อความทั่วไปในตาราง, ค่าในช่องอินพุต, รายละเอียดงานซ่อม |
| `body-sm` / `label` | 12px | 18px | Medium (500) | ป้ายกำกับ (Form Labels), ข้อความช่วยเหลือ (Helper Text), Breadcrumb |
| `badge-text` | 11px - 12px | 16px | Medium (500) | ข้อความบนสถานะ Badge และ Tag กำกับหมวดหมู่ |

---

## 4. Spacing, Elevation & Geometry

### 4.1 Border Radius Standards
- **`rounded-md` (6px - 8px)**: อินพุต (`input`, `select`), ปุ่ม (`Button`), แท็กสถานะ (`Badge`)
- **`rounded-lg` (8px - 12px)**: การ์ดกล่องข้อมูล (`Card`), แผงฟอร์มค้นหา (`SearchForm`), Dropdown Menus
- **`rounded-xl` (16px)**: หน้าต่างป๊อปอัป (`Modal`), แผงควบคุมสถิติสรุปภาพรวม (KPI Widget)
- **`rounded-full` (9999px)**: Avatar ผู้ใช้งาน, สเตตัสพิลล์ (Status Pill)

### 4.2 Elevation Vocabulary (Shadows)
- **Flat-by-Default Rule**: การ์ด แผงข้อมูล และตารางมาตรฐานจะใช้เส้นขอบ `border border-gray-200 dark:border-gray-800` โดยไม่มีเงาพื้นฐาน
- **`shadow-theme-xs`**: `0px 1px 2px 0px rgba(16, 24, 40, 0.05)` สำหรับปุ่มกดและช่องป้อนข้อมูล
- **`shadow-theme-sm`**: `0px 1px 3px 0px rgba(16, 24, 40, 0.1)` สำหรับการ์ดเมื่อมีการ Hover
- **`shadow-theme-md`**: `0px 4px 8px -2px rgba(16, 24, 40, 0.1)` สำหรับ Dropdown ลอยและตัวเลือก Autocomplete
- **`shadow-theme-xl`**: `0px 20px 24px -4px rgba(16, 24, 40, 0.08)` สำหรับ Modal Popups และ Image Viewers
- **`shadow-focus-ring`**: `0px 0px 0px 4px rgba(70, 95, 255, 0.12)` เมื่อโฟกัสที่ช่อง Input

---

## 5. Component Patterns & Specifications

### 5.1 DataTables & Sticky Action Columns
ตารางข้อมูลถือเป็นหัวใจของระบบบริหารจัดการ PMS โดยปฏิบัติตามมาตรฐานใน [`DataTable.tsx`](file:///Users/dongkub/Works/PTG-Project/pms_services/src/components/ui/table/DataTable.tsx) และ [globals.css](file:///Users/dongkub/Works/PTG-Project/pms_services/src/app/globals.css):
- **Sticky Column Right**: คอลัมน์ "จัดการ" (Actions) ทางด้านขวาสุดต้องถูกตรึงให้อยู่กับที่เสมอ (`sticky-column-right`) พร้อมตกแต่งเงา Inner Shadow ซ้าย (`box-shadow: inset -10px 0 8px -8px rgba(0,0,0,0.15)`) เพื่อแสดงให้ผู้ใช้ทราบว่าตารางสามารถเลื่อนแนวนอนได้
- **Header Styling**: พื้นหลังสีเทาอ่อน (`bg-gray-100 dark:bg-gray-800`) ขอบล่าง 1px ตัวอักษรสีเข้มกึ่งหนา (`text-xs font-semibold uppercase text-gray-700 dark:text-gray-300`)
- **Row Alternation & Hover**: รองรับการเปลี่ยนสีแถวเมื่อนำเมาส์ไปชี้ (`hover:bg-brand-25 dark:hover:bg-gray-800/60`)
- **Action Buttons Layout** ([`TableActions.tsx`](file:///Users/dongkub/Works/PTG-Project/pms_services/src/components/ui/table/TableActions.tsx)):
  - ปุ่มดูข้อมูล (`onView`): ไอคอนแว่นขยาย โทนสีฟ้า/น้ำเงิน
  - ปุ่มแก้ไข (`onEdit`): ไอคอนดินสอ โทนสีเหลืองหรือแบรนด์
  - ปุ่มอนุมัติ (`onApprove` / `onApproveBOQ`): ไอคอนถูก โทนสีเขียว
  - ปุ่มมอบหมาย (`onAssign`): ไอคอนคน/งาน โทนสีส้ม
  - ปุ่มพิมพ์ (`onPrint`): ไอคอนเครื่องพิมพ์ โทนสีเทาเข้ม
  - ปุ่มยกเลิก/ลบ (`onCancel` / `onDelete`): ไอคอนกากบาท/ถังขยะ โทนสีแดง
  - ทุกปุ่มแอ็กชันต้องถูกหุ้มด้วย `<Tooltip>` เสมอเพื่อบอกการกระทำที่ชัดเจน

### 5.2 Parent-Child Hierarchical BOQ System
โครงสร้างสำหรับระบบงานก่อสร้างและงานซ่อมอาคารตามที่ระบุใน [CONSTRUCTION_ITEMS_README.md](file:///Users/dongkub/Works/PTG-Project/pms_services/CONSTRUCTION_ITEMS_README.md):
- **Parent Row (หมวดงานหลัก)**:
  - ตัวอย่าง: *"1. งานคอนกรีตผสมแล้ว"*, *"2. งานมุงหลังคา"*
  - การจัดวาง: ตัวหนา พื้นหลังสีเทาบางเบา (`bg-gray-50`) มีไอคอน Toggle Expand/Collapse (ลูกศรชี้ลง/ชี้ขวา)
  - ช่องสรุปราคา: คำนวณผลรวมอัตโนมัติจาก Child Items
- **Child Row (รายการย่อย / ปริมาณงาน)**:
  - ตัวอย่าง: *"1.1 คอนกรีตผสมแล้ว St240Ksc (ค่าวัสดุ + ค่าแรงช่าง PTG + ค่าแรงเหมาภายนอก + ค่าเครื่องจักร)"*
  - การจัดวาง: ย่อหน้าลึก 16px-24px จากแถวหลัก
  - คอลัมน์คำนวณแยก 4 หมวดต้นทุน:
    1. ค่าวัสดุ (Material Total)
    2. ค่าแรงผู้รับเหมาภายใน PTG (Internal Labor)
    3. ค่าแรงผู้รับเหมาภายนอก (External Contractor)
    4. ค่าเครื่องจักรและอุปกรณ์ (Equipment Total)
  - บรรทัดคำนวณราคารวม: แสดงตัวเลขสีน้ำเงินเข้ม จัดชิดขวาเสมอ

### 5.3 Form Design & Specialized Input Fields
- **Searchable Select**: ใช้ `react-select` หรือ `SearchableSelect.tsx` สำหรับค้นหาอุปกรณ์, ทะเบียนรถ, พนักงาน และบริษัทผู้รับเหมา
- **Date Pickers**: 
  - ใช้ `ThaiDatePicker` สำหรับแบบฟอร์มทางการที่ต้องการปี พ.ศ. ของไทย
  - ใช้ `Flatpickr` สำหรับการเลือกช่วงเวลา (Date Range) ในหน้าค้นหาและรายงาน
- **Time Duration Selector**: คำนวณชั่วโมงและนาทีของการเข้าซ่อม (Downtime / MTTR)
- **Validation Feedback**:
  - เมื่อเกิดข้อผิดพลาด: กรอบเปลี่ยนเป็นสีแดง (`border-error-500`), มีข้อความแจ้งเตือนสีแดงขนาด 12px ใต้ช่องอินพุต
  - ไม่ควรขยับ Layout ให้กระตุกเมื่อแสดงข้อความ Error (จองพื้นที่ความสูง 18px ไว้ล่วงหน้า)

### 5.4 Multi-Level Approval Progress Bar
ในขั้นตอนการอนุมัติใบแจ้งซ่อมและเอกสาร BOQ ประกอบด้วย 4 ระดับสำคัญ:
1. **ผู้ขอเปิดงาน / หัวหน้าแผนก** (Request Created)
2. **ผู้จัดการฝ่ายงานต้นสังกัด** (Department Manager Approval)
3. **ผู้จัดการฝ่ายอำนวยการ / วิศวกรโครงการ** (Administration Director Check & Approve)
4. **กรรมการผู้จัดการ (MD Approval)**: ระดับสูงสุดสำหรับงานงบประมาณสูงหรือส่งซ่อมภายนอก
- **Visual Pattern**: แสดงเป็น Stepper หรือ Ribbon Timeline ที่ชัดเจนว่าสถานะปัจจุบันอยู่ที่ใคร และมี Timestamp บันทึกเวลาที่อนุมัติ

### 5.5 Mobile & Field Technician Experience (`/mobile`)
- รองรับการเชื่อมต่อผ่าน **LINE LIFF** และ **LINE Login** สำหรับพนักงานประจำปั๊มและช่างซ่อมบำรุง
- ปุ่ม Check-in และถ่ายภาพก่อน-หลังซ่อมต้องเป็นปุ่มใหญ่ กว้างเต็มจอ (Full Width)
- ซ่อน Sidebar นำทางแบบเดสก์ท็อป และใช้ Bottom Navigation หรือ Header Bar กะทัดรัดแทน

---

## 6. Do's and Don'ts: Operational Safeguards

### Do:
- **Do** แสดงผลตัวเลขการเงิน (ยอด BOQ, ค่าวัสดุ, ค่าแรง) ด้วย `toLocaleString('th-TH', { minimumFractionDigits: 2 })` และจัดข้อความชิดขวา (`text-right`) เสมอ
- **Do** ใช้หน้าต่างยืนยันการทำรายการที่ส่งผลต่อสถานะ (เช่น SweetAlert2 ก่อน "อนุมัติ", "ยกเลิก", หรือ "คืนงาน") พร้อมระบุเหตุผลในการคืนงานหรือไม่อนุมัติ
- **Do** ใส่ `Tooltip` ให้กับทุกปุ่มไอคอนในตาราง `TableActions` เพื่อให้ผู้ใช้ทุกระดับตำแหน่งเข้าใจฟังก์ชันได้ง่าย
- **Do** ให้ความสำคัญกับ Dark Mode ให้แน่ใจว่าพื้นหลังสีเข้ม (`bg-gray-800` / `bg-gray-900`) ใช้คู่กับข้อความสีอ่อนและไม่สูญเสีย Contrast ของเส้นขอบตาราง
- **Do** ตรึงคอลัมน์จัดการไว้ด้านขวา (`sticky-column-right`) ในตารางที่มีความกว้างเกินหน้าจอ

### Don't:
- **Don't** ใช้ความโค้งมนที่เกิน `16px` สำหรับกล่องข้อมูลและตาราง เพื่อคงความเป็นทางการของซอฟต์แวร์ระดับองค์กร
- **Don't** ซ่อนเลขที่เอกสารหรือสถานะงานซ่อมเมื่อเปิดในหน้าจอขนาดเล็ก (ให้ใช้ Horizontal Scrolling แทนการตัดทิ้ง)
- **Don't** ใช้ปุ่มบันทึกแบบซ่อน ต้องมีปุ่ม Save / Submit ที่เข้าถึงได้ทันที หรือใช้ Sticky Form Footer Bar เมื่อฟอร์มมีความยาวเกิน 1 หน้าจอ
- **Don't** ปล่อยให้เกิด Unbounded Horizontal Expansion ในหน้ามือถือ — ทุก Modal ต้องกำหนด `max-w-full` หรือ `max-w-lg` เสมอ
