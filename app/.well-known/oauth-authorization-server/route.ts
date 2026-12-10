import { NextResponse } from 'next/server';
import { authServer, CORS, originOf } from '@/lib/oauth/core';

// Metadados do servidor de autorização (RFC 8414).
export const dynamic = 'force-dynamic';
export const GET = (req: Request) => NextResponse.json(authServer(originOf(req)), { headers: CORS });
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });
