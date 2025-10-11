# โครงสร้างและวิธีการใช้งานระบบจัดการรายการค่าใช้จ่าย (Construction Items)

## 📋 ภาพรวม

ระบบนี้จัดการรายการค่าใช้จ่ายในโครงการก่อสร้างแบบ Parent-Child Structure คือ:
- **Parent Item (รายการหลัก)**: งานหลัก เช่น "งานคอนกรีตผสมแล้ว"
- **Child Items (รายการย่อย)**: รายละเอียดย่อยของงานหลัก เช่น "คอนกรีตผสมแล้ว St240Ksc"

## 🏗️ โครงสร้างข้อมูล

### Parent Item Interface
```typescript
interface ParentItem {
    id: string;              // ID ของรายการ (เช่น 'parent-1')
    itemNo: number;          // เลขที่รายการ (1, 2, 3, ...)
    name: string;            // ชื่อรายการหลัก
    quantity: number;        // ปริมาณ
    unit: string;            // หน่วย (เช่น 'ตร.ว', 'ตร.ม')
    totalPrice: number;      // ราคารวม (คำนวณจาก children)
    children: ChildItem[];   // รายการย่อย
    isEditing?: boolean;     // สถานะการแก้ไข (ใช้สำหรับ inline editing)
}
```

### Child Item Interface
```typescript
interface ChildItem {
    id: string;                    // ID ของรายการย่อย
    name: string;                  // ชื่อรายการย่อย
    quantity: number;              // ปริมาณ
    unit: string;                  // หน่วย
    pricePerUnit: number;          // ราคาต่อหน่วย (ค่าวัสดุ)
    total: number;                 // รวม (quantity × pricePerUnit)
    
    // ค่าแรงผู้รับเหมาภายใน (PTG)
    materialPricePerUnit: number;  // ราคาวัสดุต่อหน่วย
    materialTotal: number;         // รวมค่าวัสดุ
    
    // ค่าแรงผู้รับเหมาภายนอก
    laborPricePerUnit: number;     // ค่าแรงต่อหน่วย
    laborTotal: number;            // รวมค่าแรง
    
    // ค่าเครื่องจักร
    equipmentPricePerUnit: number; // ค่าเครื่องจักรต่อหน่วย
    equipmentTotal: number;        // รวมค่าเครื่องจักร
    
    // ค่าจ้างเหมา
    otherPricePerUnit: number;     // ค่าจ้างเหมาต่อหน่วย
    otherTotal: number;            // รวมค่าจ้างเหมา
}
```

## 🔧 Functions ที่สำคัญ

### Parent Item Functions

#### 1. เพิ่มรายการหลัก (Add Parent Item)
```typescript
handleAddParentItem()
```
- สร้าง Parent Item ใหม่
- กำหนดหมายเลขรายการอัตโนมัติ
- เปิดโหมดแก้ไขทันที

#### 2. แก้ไขรายการหลัก (Update Parent Item)
```typescript
handleUpdateParentItem(itemId: string, field: keyof ParentItem, value: any)
```
- แก้ไขข้อมูล Parent Item ตาม field ที่ระบุ
- คำนวณ totalPrice อัตโนมัติเมื่อมีการเปลี่ยนแปลง

#### 3. ลบรายการหลัก (Delete Parent Item)
```typescript
handleDeleteParentItem(itemId: string)
```
- แสดง Confirmation Dialog พร้อมแจ้งจำนวน Child Items
- ลบ Parent และ Children ทั้งหมดเมื่อยืนยัน
- แสดง Success Message

### Child Item Functions

#### 4. เพิ่มรายการย่อย (Add Child Item)
```typescript
handleAddChildItem(parentId: string)
```
- เพิ่ม Child Item ใหม่ใน Parent ที่ระบุ
- เปิดโหมดแก้ไขทันที

#### 5. แก้ไขรายการย่อย (Update Child Item)
```typescript
handleUpdateChildItem(parentId: string, childId: string, field: keyof ChildItem, value: any)
```
- แก้ไขข้อมูล Child Item
- คำนวณยอดรวมอัตโนมัติเมื่อมีการเปลี่ยนแปลง:
  - `total = quantity × pricePerUnit`
  - `materialTotal = quantity × materialPricePerUnit`
  - `laborTotal = quantity × laborPricePerUnit`
  - `equipmentTotal = quantity × equipmentPricePerUnit`
  - `otherTotal = quantity × otherPricePerUnit`
- อัปเดต totalPrice ของ Parent อัตโนมัติ

#### 6. ลบรายการย่อย (Delete Child Item)
```typescript
handleDeleteChildItem(parentId: string, childId: string)
```
- แสดง Confirmation Dialog
- ลบ Child Item และอัปเดต totalPrice ของ Parent
- แสดง Success Message

### Calculation Functions

#### 7. คำนวณยอดรวม Parent (Calculate Parent Total)
```typescript
calculateParentTotal(parentItem: ParentItem): number
```
- คำนวณยอดรวมของ Parent จากยอดรวมของ Children ทั้งหมด
- `parentTotal = sum(child.total)`

#### 8. คำนวณยอดรวมทั้งหมด (Calculate Grand Total)
```typescript
calculateGrandTotal(): number
```
- คำนวณยอดรวมทั้งโครงการจากยอดรวมของทุก Parent Items
- `grandTotal = sum(parent.totalPrice)`

## 🎨 UI Components

### Table Structure
- **Parent Row**: 
  - แถวสีเทาอ่อน (`bg-gray-50`)
  - แสดงข้อมูล: เลขที่, ชื่อ, ปริมาณ, หน่วย, ราคารวม
  - ปุ่ม: เพิ่ม Child (+) และ ลบ (🗑️)
  
- **Child Rows**:
  - แถวสีขาว
  - indent ด้วย `pl-6` และมีเครื่องหมาย "-" นำหน้า
  - แสดงข้อมูลรายละเอียด BOQ
  - ปุ่ม: ลบ (🗑️)

- **Grand Total Row**:
  - แถวสีเทา (`bg-gray-100`)
  - ปุ่มเพิ่มรายการหลัก
  - แสดงยอดรวมทั้งหมด

## 💡 วิธีการใช้งาน

### 1. เพิ่มรายการหลักใหม่
1. คลิกปุ่ม "เพิ่มรายการ" ที่แถว Grand Total
2. ระบบจะสร้าง Parent Item ใหม่พร้อมเลขที่อัตโนมัติ
3. กรอกข้อมูล: ชื่อรายการ, ปริมาณ, หน่วย

### 2. เพิ่มรายการย่อย
1. คลิกปุ่ม (+) สีน้ำเงินที่แถว Parent
2. ระบบจะสร้าง Child Item ใหม่ภายใต้ Parent นั้น
3. กรอกข้อมูลรายละเอียด:
   - ชื่อรายการย่อย
   - ปริมาณ
   - ราคาต่อหน่วยตามหมวด (วัสดุ, แรงงาน, เครื่องจักร, อื่นๆ)
4. ระบบจะคำนวณยอดรวมอัตโนมัติ

### 3. แก้ไขรายการ
- กรณีนี้ยังไม่ได้ implement inline editing
- แนะนำให้เพิ่ม inline editing mode ในอนาคต
- หรือเพิ่ม Modal สำหรับแก้ไข

### 4. ลบรายการ
- **ลบ Parent**: คลิกปุ่ม 🗑️ สีแดงที่แถว Parent
  - ระบบจะแสดง Confirmation
  - ถ้ามี Child จะแจ้งเตือนว่าจะถูกลบด้วย
  
- **ลบ Child**: คลิกปุ่ม 🗑️ ที่แถว Child
  - ระบบจะแสดง Confirmation
  - Parent totalPrice จะถูกคำนวณใหม่อัตโนมัติ

## 🔄 Data Flow

```
1. User Action → 2. Handler Function → 3. State Update → 4. Re-render → 5. Calculate Totals
```

### ตัวอย่าง: เพิ่ม Child Item
```
คลิกปุ่ม (+) 
  ↓
handleAddChildItem(parentId) 
  ↓
setProjectItems (เพิ่ม child ใน parent.children)
  ↓
Component re-render
  ↓
แสดง Child Row ใหม่
```

### ตัวอย่าง: แก้ไข Child Quantity
```
เปลี่ยนค่า quantity
  ↓
handleUpdateChildItem(parentId, childId, 'quantity', value)
  ↓
คำนวณ child.total = quantity × pricePerUnit
คำนวณ child.materialTotal, laborTotal, etc.
  ↓
คำนวณ parent.totalPrice = sum(children.total)
  ↓
setProjectItems (อัปเดต state)
  ↓
Component re-render พร้อมแสดงยอดรวมใหม่
```

## 🚀 การพัฒนาเพิ่มเติม

### แนะนำให้เพิ่ม Features:

1. **Inline Editing Mode**
   - คลิกที่ Cell เพื่อแก้ไข
   - ใช้ `editingItemId` และ `editingChildId` state ที่มีอยู่แล้ว

2. **Modal สำหรับแก้ไข**
   - เปิด Modal เมื่อคลิกแก้ไข
   - Form สำหรับกรอกข้อมูลครบถ้วน

3. **Drag & Drop**
   - ลากเรียงลำดับ Parent Items
   - ใช้ library เช่น `react-beautiful-dnd`

4. **Import/Export**
   - นำเข้าข้อมูลจาก Excel/CSV
   - ส่งออกเป็น PDF หรือ Excel

5. **Validation**
   - ตรวจสอบข้อมูลก่อนบันทึก
   - แจ้งเตือนเมื่อข้อมูลไม่ครบ

6. **API Integration**
   - บันทึกข้อมูลลง Database
   - โหลดข้อมูลจาก API

## 📝 ตัวอย่างการใช้งาน Functions

### เพิ่ม Parent Item
```typescript
// คลิกปุ่มเพิ่มรายการ
<button onClick={handleAddParentItem}>
    เพิ่มรายการ
</button>
```

### เพิ่ม Child Item
```typescript
// คลิกปุ่ม + ที่ Parent Row
<button onClick={() => handleAddChildItem(parent.id)}>
    <FontAwesomeIcon icon={faPlus} />
</button>
```

### ลบ Parent Item
```typescript
// คลิกปุ่มลบที่ Parent Row
<button onClick={() => handleDeleteParentItem(parent.id)}>
    <FontAwesomeIcon icon={faTrash} />
</button>
```

### ลบ Child Item
```typescript
// คลิกปุ่มลบที่ Child Row
<button onClick={() => handleDeleteChildItem(parent.id, child.id)}>
    <FontAwesomeIcon icon={faTrash} />
</button>
```

## 🎯 สรุป

ระบบนี้ออกแบบมาเพื่อ:
- ✅ จัดการรายการแบบ Parent-Child
- ✅ คำนวณยอดรวมอัตโนมัติ
- ✅ ลบ Parent พร้อม Children ทั้งหมด
- ✅ แสดง Confirmation ก่อนลบ
- ✅ รองรับการขยายฟีเจอร์ในอนาคต

**หมายเหตุ**: Functions `handleUpdateParentItem` และ `handleUpdateChildItem` พร้อมใช้งานแล้ว แต่ยังไม่ได้ implement UI สำหรับ inline editing ให้เพิ่ม UI ตามความต้องการ
