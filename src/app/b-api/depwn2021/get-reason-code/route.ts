import { NextRequest, NextResponse } from 'next/server'

const DEPWN2021_BASE_URL = process.env.NEXT_PUBLIC_API_DEPWN || 'https://www.ptg.co.th/siteservice/api'
const API_KEY = process.env.NEXT_PUBLIC_API_KEY_DEPWN || ''

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // console.log('POST Request Body:', body)
    // console.log('Calling external API:', `${DEPWN2021_BASE_URL}/MaterialRequisition/GetReasonCode`)
    
    // เรียก external API
    const response = await fetch(`${DEPWN2021_BASE_URL}/MaterialRequisition/GetReasonCode`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ApiKey': API_KEY,
      } as Record<string, string>,
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      const errorText = await response.text()
      // 401 = Unauthorized → มักเป็น ApiKey ผิด/ไม่มี หรือ depwn ไม่อนุญาต IP ของ server (เช่น stg)
      if (response.status === 401) {
        return NextResponse.json(
          {
            error: 'External API returned 401 Unauthorized',
            message: 'depwn API ปฏิเสธการยิงจาก server นี้ (ตรวจสอบ NEXT_PUBLIC_API_KEY_DEPWN และ NEXT_PUBLIC_API_DEPWN บน environment นั้น หรือให้ depwn เปิดอนุญาต IP ของ stg)',
            API_KEY: API_KEY,
            DEPWN2021_BASE_URL: DEPWN2021_BASE_URL,
            detail: errorText,
            timestamp: new Date().toISOString()
          },
          { status: 502 }
        )
      }
      throw new Error(`External API error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    // console.log('External API Response Data:', data)
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
