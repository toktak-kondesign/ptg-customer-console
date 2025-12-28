import {
  fetchAndGroupRepairServiceWaitingList,
  GroupedEquipmentData,
  LineNotificationPayload,
} from './repairServiceWaitingService';

/**
 * Controller สำหรับดึงข้อมูลรายการรอเปิดใบแจ้งซ่อมและจัดกลุ่มตามอุปกรณ์
 * 
 * @example
 * const controller = new RepairServiceWaitingController();
 * const result = await controller.getGroupedRepairServiceList({
 *   page: 1,
 *   perPage: 10,
 *   search: '',
 * });
 * 
 * // ใช้ข้อมูลที่จัดกลุ่มแล้ว
 * console.log(result.groupedData);
 * 
 * // ส่งข้อมูลไป Line Notification
 * await controller.sendLineNotification(result.lineNotificationPayload);
 */
export class RepairServiceWaitingController {
  /**
   * ดึงข้อมูลรายการรอเปิดใบแจ้งซ่อมและจัดกลุ่มตามอุปกรณ์
   */
  async getGroupedRepairServiceList(params: {
    page?: number;
    perPage?: number;
    order?: string;
    sort?: 'asc' | 'desc';
    repair_list_id?: string;
    equipType_code?: string;
    search?: string;
  }): Promise<{
    groupedData: GroupedEquipmentData[];
    lineNotificationPayload: LineNotificationPayload[];
    total: number;
    page: string;
    perPage: string;
  }> {
    try {
      const result = await fetchAndGroupRepairServiceWaitingList(params);
      return result;
    } catch (error) {
      console.error('Error fetching grouped repair service list:', error);
      throw error;
    }
  }

  /**
   * จัดรูปแบบข้อมูลสำหรับส่งไป Line Notification
   * สร้าง JSON payload ที่พร้อมส่งเข้า API
   */
  prepareLineNotificationPayload(
    groupedData: GroupedEquipmentData[]
  ): {
    messages: Array<{
      equipment: string;
      vehicleId: string;
      staffName: string;
      maintenanceItems: string;
      totalItems: number;
      details: Array<{
        name: string;
        status: string;
        nextAppointment: string;
        nextMileage: number | null;
      }>;
    }>;
    summary: {
      totalEquipments: number;
      totalMaintenanceItems: number;
    };
  } {
    const messages = groupedData.map((equipment) => ({
      equipment: equipment.Description,
      vehicleId: equipment.xVehicleID_c,
      staffName: equipment.staffName,
      maintenanceItems: equipment.maintenanceItems
        .map((item) => item.repair_list_name)
        .join(', '),
      totalItems: equipment.totalItems,
      details: equipment.maintenanceItems.map((item) => ({
        name: item.repair_list_name,
        status: item.pm_status_name,
        nextAppointment: item.next_appointmentDate,
        nextMileage: item.next_appointment_mileage,
      })),
    }));

    const totalMaintenanceItems = groupedData.reduce(
      (sum, equipment) => sum + equipment.totalItems,
      0
    );

    return {
      messages,
      summary: {
        totalEquipments: groupedData.length,
        totalMaintenanceItems,
      },
    };
  }

  /**
   * สร้าง Line Notification Message Format
   * สำหรับส่งผ่าน Line Notify API
   */
  createLineNotificationMessage(groupedData: GroupedEquipmentData[]): string {
    let message = '🔧 รายการรอเปิดใบแจ้งซ่อม\n';
    message += '━━━━━━━━━━━━━━━━━━━━\n\n';

    groupedData.forEach((equipment, index) => {
      message += `📍 อุปกรณ์ที่ ${index + 1}\n`;
      message += `🚗 ${equipment.Description}\n`;
      message += `🔖 ทะเบียน: ${equipment.xVehicleID_c}\n`;
      message += `👤 ผู้รับผิดชอบ: ${equipment.staffName}\n`;
      message += `\n📋 รายการบำรุงรักษา (${equipment.totalItems} รายการ):\n`;

      equipment.maintenanceItems.forEach((item, itemIndex) => {
        message += `  ${itemIndex + 1}. ${item.repair_list_name}\n`;
        message += `     สถานะ: ${item.pm_status_name}\n`;
        message += `     นัดหมายครั้งถัดไป: ${item.next_appointmentDate}`;
        if (item.next_appointment_mileage) {
          message += ` | ${item.next_appointment_mileage.toLocaleString()} กม.`;
        }
        message += '\n';
      });

      message += '\n';
    });

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `📊 สรุป: ${groupedData.length} อุปกรณ์ | ${groupedData.reduce(
      (sum, eq) => sum + eq.totalItems,
      0
    )} รายการบำรุงรักษา`;

    return message;
  }

  /**
   * ส่ง Line Notification (ตัวอย่าง - ต้องเพิ่ม Line API configuration)
   * 
   * @param groupedData - ข้อมูลที่จัดกลุ่มแล้ว
   * @param lineToken - Line Notify Token (optional)
   */
  async sendLineNotification(
    groupedData: GroupedEquipmentData[],
    lineToken?: string
  ): Promise<void> {
    try {
      const message = this.createLineNotificationMessage(groupedData);

      // TODO: เพิ่ม Line Notify API call
      if (lineToken) {
        // const response = await fetch('https://notify-api.line.me/api/notify', {
        //   method: 'POST',
        //   headers: {
        //     'Content-Type': 'application/x-www-form-urlencoded',
        //     'Authorization': `Bearer ${lineToken}`,
        //   },
        //   body: `message=${encodeURIComponent(message)}`,
        // });
        console.log('Line Token provided:', lineToken.substring(0, 10) + '...');
      }

      console.log('Line Notification Message:');
      console.log(message);
      console.log('\nJSON Payload for custom API:');
      console.log(JSON.stringify(this.prepareLineNotificationPayload(groupedData), null, 2));
    } catch (error) {
      console.error('Error sending Line notification:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const repairServiceWaitingController = new RepairServiceWaitingController();
