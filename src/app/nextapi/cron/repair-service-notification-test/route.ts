import { NextRequest, NextResponse } from 'next/server';

/**
 * Test endpoint with mock data - ไม่เรียก API backend
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');
    const secretToken = process.env.CRON_SECRET_TOKEN || 'kdsdev@PTG';

    if (!token || token !== secretToken) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Unauthorized - Invalid or missing token' 
        },
        { status: 401 }
      );
    }

    // Mock data สำหรับทดสอบ
    const mockGroupedData = [
      {
        Description: 'A10-40:เก๋ง',
        xVehicleID_c: 'กฉ 4488',
        empCode: '000037',
        staffName: 'นายพงศ์พันธ์ รัตนมุสิก',
        repair_type_id: '9AF8026E-7A5E-4285-93DF-2D16F9DAF394',
        repair_type_name: 'ยานพาหนะ ยานยนต์ (รถบริการและรถบรรทุก)',
        maintenanceItems: [
          {
            event_id: 3,
            event_id_hash: 'eccbc87e4b5ce2fe28308fd9f2a7baf3',
            repair_list_name: 'เปลี่ยนน้ำมันเครื่อง',
            pm_status: 2,
            pm_status_name: 'ใกล้ถึงกำหนดเปลี่ยน',
            latest_mileage: 70040,
            latest_working_hours: null,
            next_appointment_hours: null,
            latest_serviceDate: '2025-02-28',
            next_appointment_mileage: 80040,
            next_appointmentDate: '2025-08-27',
            details: 'เปลี่ยนน้ำมันเครื่อง',
          },
          {
            event_id: 4,
            event_id_hash: 'a87ff679a2f3e71d9181a67b7542122c',
            repair_list_name: 'เปลี่ยนน้ำมันเกียร์',
            pm_status: 2,
            pm_status_name: 'ใกล้ถึงกำหนดเปลี่ยน',
            latest_mileage: 40000,
            latest_working_hours: null,
            next_appointment_hours: null,
            latest_serviceDate: '2024-06-26',
            next_appointment_mileage: 80000,
            next_appointmentDate: '2025-11-08',
            details: 'เปลี่ยนน้ำมันเกียร์',
          },
        ],
        totalItems: 2,
      },
    ];

    const mockPayload = {
      messages: mockGroupedData.map((equipment) => ({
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
      })),
      summary: {
        totalEquipments: mockGroupedData.length,
        totalMaintenanceItems: mockGroupedData.reduce(
          (sum, eq) => sum + eq.totalItems,
          0
        ),
      },
    };

    return NextResponse.json({
      success: true,
      message: 'Test endpoint with mock data',
      data: {
        totalEquipments: mockPayload.summary.totalEquipments,
        totalMaintenanceItems: mockPayload.summary.totalMaintenanceItems,
        timestamp: new Date().toISOString(),
      },
      payload: mockPayload,
      preview: {
        equipments: mockGroupedData.slice(0, 3).map((eq) => ({
          description: eq.Description,
          vehicleId: eq.xVehicleID_c,
          itemsCount: eq.totalItems,
        })),
      },
    });
  } catch (error) {
    console.error('[Test] Error:', error);

    let errorMessage = 'Internal server error';
    let errorDetails = null;

    if (error instanceof Error) {
      errorMessage = error.message;
      errorDetails = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        details: errorDetails,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
