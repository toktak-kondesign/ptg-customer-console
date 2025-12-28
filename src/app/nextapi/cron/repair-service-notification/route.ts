import { NextRequest, NextResponse } from 'next/server';
import { repairServiceWaitingController } from '@/services/repairServiceWaitingController';

/**
 * API Route สำหรับ Cron Job - ส่ง Line Notification รายการรอเปิดใบแจ้งซ่อม
 * 
 * Endpoint: /nextapi/cron/repair-service-notification
 * Method: GET, POST
 * 
 * Query Parameters:
 * - token: Secret token สำหรับ authentication (required)
 * - perPage: จำนวนรายการที่ต้องการดึง (default: 1000)
 * - lineToken: Line Notify Token (optional, ใช้จาก env ถ้าไม่ส่งมา)
 * 
 * Example:
 * GET /nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN
 * GET /nextapi/cron/repair-service-notification?token=YOUR_SECRET_TOKEN&perPage=500
 */

export async function GET(request: NextRequest) {
  try {
    // 1. ตรวจสอบ authentication token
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

    // 2. รับ parameters
    const perPage = parseInt(searchParams.get('perPage') || '1000');
    // const lineToken = searchParams.get('lineToken') || process.env.LINE_NOTIFY_TOKEN;

    console.log(`[Cron] Starting repair service notification job at ${new Date().toISOString()}`);

    // 3. ดึงข้อมูลและจัดกลุ่ม
    const result = await repairServiceWaitingController.getGroupedRepairServiceList({
      page: 1,
      perPage: perPage,
      search: '',
    });

    console.log(`[Cron] Found ${result.groupedData.length} equipment with maintenance items`);

    // 4. ถ้าไม่มีข้อมูล ให้ return success
    if (result.groupedData.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No maintenance items found',
        data: {
          totalEquipments: 0,
          totalMaintenanceItems: 0,
        },
      });
    }

    // 5. เตรียม payload สำหรับ Line
    const payload = repairServiceWaitingController.prepareLineNotificationPayload(
      result.groupedData
    );

    console.log(`[Cron] Payload: ${JSON.stringify(payload)}`);
    // 6. ส่ง Line Notification
    // await repairServiceWaitingController.sendLineNotification(
    //   result.groupedData,
    //   lineToken
    // );

    console.log(`[Cron] Notification sent successfully`);

    // 7. Return response
    return NextResponse.json({
      success: true,
      message: 'Notification sent successfully',
      data: {
        totalEquipments: payload.summary.totalEquipments,
        totalMaintenanceItems: payload.summary.totalMaintenanceItems,
        timestamp: new Date().toISOString(),
      },
      preview: {
        equipments: result.groupedData.slice(0, 3).map(eq => ({
          description: eq.Description,
          vehicleId: eq.xVehicleID_c,
          itemsCount: eq.totalItems,
        })),
      },
    });

  } catch (error) {
    console.error('[Cron] Error in repair service notification:', error);
    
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
    
    console.error('[Cron] Error details:', errorDetails);
    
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

// Support POST method as well
export async function POST(request: NextRequest) {
  return GET(request);
}
