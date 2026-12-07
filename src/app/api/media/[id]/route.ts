import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { getScopedGrantIds, getSessionUser } from '@/lib/auth/session';
import { resolveMediaAccess } from '@/lib/db/repositories';
import { readSafeMediaFile } from '@/lib/media/storage';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: 'Invalid media identifier.' }, { status: 400 });
  }

  const user = await getSessionUser();
  const grantIds = await getScopedGrantIds();
  const { allowed, asset } = resolveMediaAccess(id, user, grantIds);

  if (!asset) {
    return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 });
  }
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden: project permission required.' }, { status: 403 });
  }

  const bytes = readSafeMediaFile(asset.storage_path);
  if (!bytes) {
    return NextResponse.json({ error: 'Asset binary missing.' }, { status: 404 });
  }

  const cacheControl =
    asset.is_restricted === 1 ? 'private, no-store, max-age=0' : 'public, max-age=86400';

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': asset.mime_type,
      'Content-Length': String(bytes.length),
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
