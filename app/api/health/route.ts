
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    {
      app: 'StyleTech BD',
      status: 'ok',
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
