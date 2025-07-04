import { NextRequest, NextResponse } from 'next/server'

const DEPWN2021_BASE_URL = process.env.NEXT_PUBLIC_API_DEPWN || 'https://depwn2021.ptg.co.th/siteservice/api'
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

    // console.log('External API Response Status:', response.status)

    if (!response.ok) {
      const errorText = await response.text()
      // console.error('External API Error Response:', errorText)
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
