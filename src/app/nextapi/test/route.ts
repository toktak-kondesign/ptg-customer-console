import { NextResponse } from 'next/server';

/**
 * Simple test endpoint to verify Next.js API routes are working
 */
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      message: 'Next.js API route is working!',
      timestamp: new Date().toISOString(),
      env: {
        hasApiBaseUrl: !!process.env.NEXT_PUBLIC_API_URL,
        hasCronToken: !!process.env.CRON_SECRET_TOKEN,
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
