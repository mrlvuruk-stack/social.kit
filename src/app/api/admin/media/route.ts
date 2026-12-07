import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { validateAndSaveMediaBuffer } from '@/lib/media/storage';
import { insertMediaAsset, listMediaAssetsAdmin, writeAuditLog } from '@/lib/db/repositories';

export async function GET() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ assets: listMediaAssetsAdmin() });
}

export async function POST(req: Request) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart upload.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file field.' }, { status: 400 });
  }

  const altText = String(formData.get('alt_text') || file.name).slice(0, 200);
  const isRestricted = String(formData.get('is_restricted') || '') === 'true';

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = validateAndSaveMediaBuffer(buffer, file.type);
    const id = crypto.randomUUID();
    const asset = insertMediaAsset({
      id,
      filename: saved.filename,
      original_name: file.name.slice(0, 160),
      mime_type: saved.mimeType,
      size_bytes: saved.sizeBytes,
      storage_path: saved.storagePath,
      alt_text: altText,
      is_restricted: isRestricted,
      uploaded_by: admin.id,
    });
    writeAuditLog(admin.id, 'MEDIA_UPLOADED', 'media', id, { mime: saved.mimeType, size: saved.sizeBytes });
    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload rejected.' },
      { status: 400 }
    );
  }
}
