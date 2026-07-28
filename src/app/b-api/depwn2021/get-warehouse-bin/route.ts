import { NextRequest, NextResponse } from 'next/server'

const DEPWN2021_BASE_URL = process.env.NEXT_PUBLIC_API_DEPWN || 'https://depwn2021.ptg.co.th/siteservice/api'
const API_KEY = process.env.NEXT_PUBLIC_API_KEY_DEPWN || ''

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const response = await fetch(`${DEPWN2021_BASE_URL}/MaterialRequisition/GetWarehouseBin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ApiKey': API_KEY,
      } as Record<string, string>,
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`External API error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()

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
