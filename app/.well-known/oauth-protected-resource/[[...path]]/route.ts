import { NextResponse } from 'next/server';
import { CORS, originOf, protectedResource } from '@/lib/oauth/core';

// Metadados do recurso protegido (RFC 9728): dizem ao Claude onde está o servidor de autorização. Servem em /.well-known/oauth-protected-resource e com o caminho do recurso (/api/mcp).
export const dynamic = 'force-dynamic';
export const GET = (req: Request) => NextResponse.json(protectedResource(originOf(req)), { headers: CORS });
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });
