/**
 * ตัวอย่างการใช้งาน Repair Service Waiting Controller
 * สำหรับดึงข้อมูลและจัดกลุ่มรายการบำรุงรักษาตามอุปกรณ์
 */

import { repairServiceWaitingController } from './repairServiceWaitingController';

/**
 * ตัวอย่างที่ 1: ดึงข้อมูลและแสดงผลแบบ grouped
 */
export async function example1_fetchAndGroupData() {
  console.log('=== Example 1: Fetch and Group Data ===\n');

  try {
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 10,
      search: '',
    });

    console.log(`Total Equipment: ${result.groupedData.length}`);
    console.log(`Total Records: ${result.total}\n`);

    result.groupedData.forEach((equipment, index) => {
      console.log(`\n${index + 1}. ${equipment.Description} (${equipment.xVehicleID_c})`);
      console.log(`   ผู้รับผิดชอบ: ${equipment.staffName}`);
      console.log(`   รายการบำรุงรักษา (${equipment.totalItems} รายการ):`);
      
      equipment.maintenanceItems.forEach((item, idx) => {
        console.log(`      ${idx + 1}. ${item.repair_list_name}`);
        console.log(`         - สถานะ: ${item.pm_status_name}`);
        console.log(`         - นัดหมาย: ${item.next_appointmentDate}`);
      });
    });

    return result;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * ตัวอย่างที่ 2: เตรียม JSON payload สำหรับ Line Notification
 */
export async function example2_prepareLinePayload() {
  console.log('\n=== Example 2: Prepare Line Notification Payload ===\n');

  try {
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 100,
    });

    const payload = repairServiceWaitingController.prepareLineNotificationPayload(
      result.groupedData
    );

    console.log('JSON Payload for Line Notification:');
    console.log(JSON.stringify(payload, null, 2));

    return payload;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * ตัวอย่างที่ 3: สร้าง Line message และแสดงผล
 */
export async function example3_createLineMessage() {
  console.log('\n=== Example 3: Create Line Message ===\n');

  try {
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 100,
    });

    const message = repairServiceWaitingController.createLineNotificationMessage(
      result.groupedData
    );

    console.log('Line Notification Message:');
    console.log(message);

    return message;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * ตัวอย่างที่ 4: ส่ง Line Notification (แสดงตัวอย่าง)
 */
export async function example4_sendLineNotification() {
  console.log('\n=== Example 4: Send Line Notification ===\n');

  try {
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 100,
    });

    // ส่ง notification (ในตัวอย่างนี้จะแสดงผลใน console)
    await repairServiceWaitingController.sendLineNotification(
      result.groupedData
      // 'YOUR_LINE_TOKEN_HERE' // uncomment และใส่ token จริงเมื่อต้องการส่งจริง
    );

    console.log('\n✅ Notification prepared successfully!');
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * ตัวอย่างที่ 5: กรองข้อมูลตามเงื่อนไข
 */
export async function example5_filterData() {
  console.log('\n=== Example 5: Filter Data ===\n');

  try {
    // กรองตามประเภทอุปกรณ์
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 100,
      equipType_code: '9AF8026E-7A5E-4285-93DF-2D16F9DAF394', // ยานพาหนะ
      search: 'เก๋ง',
    });

    console.log(`Filtered Equipment: ${result.groupedData.length}`);
    
    result.groupedData.forEach((equipment) => {
      console.log(`\n- ${equipment.Description} (${equipment.xVehicleID_c})`);
      console.log(`  รายการ: ${equipment.maintenanceItems.map(i => i.repair_list_name).join(', ')}`);
    });

    return result;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * ตัวอย่างที่ 6: สร้าง summary report
 */
export async function example6_createSummaryReport() {
  console.log('\n=== Example 6: Create Summary Report ===\n');

  try {
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: 1000, // ดึงทั้งหมด
    });

    const payload = repairServiceWaitingController.prepareLineNotificationPayload(
      result.groupedData
    );

    console.log('📊 Summary Report');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Total Equipment: ${payload.summary.totalEquipments}`);
    console.log(`Total Maintenance Items: ${payload.summary.totalMaintenanceItems}`);
    console.log(`Average Items per Equipment: ${(payload.summary.totalMaintenanceItems / payload.summary.totalEquipments).toFixed(2)}`);
    
    console.log('\n📋 Equipment List:');
    payload.messages.forEach((msg, index) => {
      console.log(`${index + 1}. ${msg.equipment} (${msg.vehicleId}) - ${msg.totalItems} รายการ`);
    });

    return payload;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

/**
 * รัน example ทั้งหมด
 */
export async function runAllExamples() {
  console.log('🚀 Running All Examples...\n');
  
  try {
    await example1_fetchAndGroupData();
    await example2_prepareLinePayload();
    await example3_createLineMessage();
    await example4_sendLineNotification();
    await example5_filterData();
    await example6_createSummaryReport();
    
    console.log('\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('\n❌ Error running examples:', error);
  }
}

// Export สำหรับใช้งานใน component อื่น
export {
  repairServiceWaitingController,
};
