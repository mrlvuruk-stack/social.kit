import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_SIGNATURES: Record<
  string,
  { ext: string; verify: (buf: Buffer) => boolean }
> = {
  'image/png': {
    ext: '.png',
    verify: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  'image/jpeg': {
    ext: '.jpg',
    verify: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  'image/webp': {
    ext: '.webp',
    verify: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
  'video/mp4': {
    ext: '.mp4',
    verify: (b) => b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp',
  },
  'video/webm': {
    ext: '.webm',
    verify: (b) =>
      b.length >= 4 &&
      b[0] === 0x1a &&
      b[1] === 0x45 &&
      b[2] === 0xdf &&
      b[3] === 0xa3,
  },
};

export function resolveBundledSeedUploadsDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), 'data', 'uploads');
}

export function resolveUploadsDir(): string {
  const configured = process.env.SOLVARK_UPLOADS_DIR;
  const dir = configured
    ? path.isAbsolute(configured)
      ? configured
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured)
    : process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
      ? path.join(os.tmpdir(), 'solvark-uploads')
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), 'data', 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function validateAndSaveMediaBuffer(
  buffer: Buffer,
  declaredMime: string
): { filename: string; storagePath: string; mimeType: string; sizeBytes: number } {
  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 10 MB upload limit.');
  }
  const spec = ALLOWED_SIGNATURES[declaredMime];
  if (!spec || !spec.verify(buffer)) {
    throw new Error('Unsupported or mismatched file content. Allowed: PNG, JPEG, WebP, MP4, WebM.');
  }

  const uploadsDir = resolveUploadsDir();
  const safeName = `${crypto.randomUUID()}${spec.ext}`;
  const target = path.resolve(uploadsDir, path.basename(safeName));
  if (!target.startsWith(uploadsDir + path.sep) && path.dirname(target) !== uploadsDir) {
    throw new Error('Invalid storage path.');
  }

  fs.writeFileSync(target, buffer);
  return {
    filename: safeName,
    storagePath: target,
    mimeType: declaredMime,
    sizeBytes: buffer.length,
  };
}

export function readSafeMediaFile(storagePath: string): Buffer | null {
  const name = path.basename(storagePath);
  const dirs = [resolveUploadsDir(), resolveBundledSeedUploadsDir()];
  for (const dir of dirs) {
    const resolved = path.resolve(dir, name);
    if (!resolved.startsWith(dir + path.sep) && path.dirname(resolved) !== dir) {
      continue;
    }
    if (fs.existsSync(resolved)) {
      return fs.readFileSync(resolved);
    }
  }
  return null;
}
