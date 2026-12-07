import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'solvark-test-'));
process.env.SOLVARK_DB_PATH = path.join(tmpDir, 'test.db');
process.env.SOLVARK_UPLOADS_DIR = path.join(tmpDir, 'uploads');
process.env.SOLVARK_SESSION_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

import { resetDbForTests, resolveDbPath } from '../src/lib/db/connection';
import { ensureSeeded } from '../src/lib/db/seed';
import {
  createCategory,
  createClientUser,
  createInquiry,
  createProject,
  findUserByEmail,
  getAdminDashboardStats,
  getInviteByRawToken,
  grantClientPermission,
  listAuditLogsAdmin,
  listCategoriesWithCounts,
  listPublicProjects,
  patchProjectControls,
  resolveMediaAccess,
  resolveProjectAccessBySlug,
  revokeClientPermission,
  updateInquiryStatus,
} from '../src/lib/db/repositories';
import { hashPassword, signPayload, verifyPassword, verifySignedPayload } from '../src/lib/auth/crypto';
import { checkRateLimit, resetRateLimitsForTests } from '../src/lib/auth/rate-limit';
import { readSafeMediaFile, resolveUploadsDir, validateAndSaveMediaBuffer } from '../src/lib/media/storage';
import { inquirySchema, projectWriteSchema } from '../src/lib/validation/schemas';
import type { SafeUser } from '../src/lib/db/types';

function toSafe(u: NonNullable<ReturnType<typeof findUserByEmail>>): SafeUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    company: u.company,
    is_active: u.is_active,
    created_at: u.created_at,
    updated_at: u.updated_at,
  };
}

describe('SOLVARK Security, CMS & Client Permission Platform', () => {
  before(() => {
    ensureSeeded();
  });

  after(() => {
    resetDbForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('hashes and verifies passwords with unique random salts and HMAC cookies', () => {
    const h1 = hashPassword('StrongPass!2026');
    const h2 = hashPassword('StrongPass!2026');
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword('StrongPass!2026', h1), true);
    assert.equal(verifyPassword('WrongPass!2026', h1), false);

    const signed = signPayload({ ids: ['g1'], exp: Date.now() + 10_000 });
    assert.deepEqual(verifySignedPayload<{ ids: string[] }>(signed)?.ids, ['g1']);
    assert.equal(verifySignedPayload(signed + 'tamper'), null);
  });

  it('strictly filters public portfolio to PUBLISHED + PUBLIC projects', () => {
    const publicProjects = listPublicProjects();
    const slugs = publicProjects.map((p) => p.slug);
    assert.equal(publicProjects.length, 5);
    assert.ok(slugs.includes('finledger-treasury-os'));
    assert.ok(!slugs.includes('meridian-deal-room'), 'Client-restricted project leaked to public list');
    assert.ok(!slugs.includes('kestrel-autonomous-dispatch'), 'Draft project leaked to public list');

    const byCat = listPublicProjects({ categorySlug: 'web-platforms' });
    assert.equal(byCat.length, 1);
    assert.equal(byCat[0].slug, 'finledger-treasury-os');

    const bySearch = listPublicProjects({ search: 'telemetry' });
    assert.equal(bySearch.length, 1);
    assert.equal(bySearch[0].slug, 'kinetix-fleet-telemetry');
  });

  it('blocks DRAFT projects from anonymous users while allowing ADMIN preview', () => {
    const admin = toSafe(findUserByEmail('admin@solvark.studio')!);
    const anonRes = resolveProjectAccessBySlug('kestrel-autonomous-dispatch', null, []);
    assert.equal(anonRes.state, 'NOT_FOUND');

    const adminRes = resolveProjectAccessBySlug('kestrel-autonomous-dispatch', admin, []);
    assert.equal(adminRes.state, 'ALLOWED');
    if (adminRes.state === 'ALLOWED') {
      assert.equal(adminRes.isAdminPreview, true);
    }
  });

  it('enforces client-restricted project and media isolation + instant revocation', () => {
    const admin = toSafe(findUserByEmail('admin@solvark.studio')!);
    const client = toSafe(findUserByEmail('client@meridian.example')!);

    // Anonymous denied both slug and restricted media
    const anonGate = resolveProjectAccessBySlug('meridian-deal-room', null, []);
    assert.equal(anonGate.state, 'FORBIDDEN_RESTRICTED');

    const meridianForAdmin = resolveProjectAccessBySlug('meridian-deal-room', admin, []);
    assert.equal(meridianForAdmin.state, 'ALLOWED');
    if (meridianForAdmin.state !== 'ALLOWED') return;

    const restrictedCoverId = meridianForAdmin.project.cover_image_id!;
    const mediaAnon = resolveMediaAccess(restrictedCoverId, null, []);
    assert.equal(mediaAnon.allowed, false);

    // Authorized client account allowed both slug and media
    const clientGate = resolveProjectAccessBySlug('meridian-deal-room', client, []);
    assert.equal(clientGate.state, 'ALLOWED');
    const mediaClient = resolveMediaAccess(restrictedCoverId, client, []);
    assert.equal(mediaClient.allowed, true);

    // Create a second restricted project NOT assigned to client@meridian.example
    const cat = listCategoriesWithCounts()[0];
    const secondProj = createProject(
      {
        title: 'Helios Sovereign Cloud',
        slug: 'helios-sovereign-cloud',
        client_name: 'Helios Defense',
        industry: 'Cloud Infrastructure',
        year: 2026,
        summary: 'Air-gapped container orchestration control plane for regulated deployments.',
        challenge: 'Zero outbound connectivity requirements across clustered environments.',
        solution: 'Delivered signed offline registry bundles and strict RBAC enforcement.',
        deliverables: ['Control Plane'],
        tech_stack: ['Rust', 'Kubernetes'],
        metrics: [],
        category_id: cat.id,
        tags: ['Security'],
        is_featured: false,
        display_order: 20,
        status: 'PUBLISHED',
        visibility: 'CLIENT_RESTRICTED',
      },
      admin.id
    );

    // Existing client user MUST NOT access Helios
    assert.equal(resolveProjectAccessBySlug('helios-sovereign-cloud', client, []).state, 'FORBIDDEN_RESTRICTED');

    // Issue scoped invite link for Helios with passcode
    const { permission, rawToken } = grantClientPermission(
      {
        project_id: secondProj.id,
        mode: 'SCOPED_LINK',
        access_label: 'Helios Board Review',
        passcode: '9988',
        can_download: false,
        expires_in_days: 7,
      },
      admin.id
    );
    assert.ok(rawToken);
    const invite = getInviteByRawToken(rawToken!);
    assert.ok(invite);
    assert.equal(verifyPassword('9988', invite!.passcode_hash!), true);

    // Grant cookie unlocks Helios
    assert.equal(resolveProjectAccessBySlug('helios-sovereign-cloud', null, [permission.id]).state, 'ALLOWED');

    // Revoking permission immediately revokes access even with the grant ID
    assert.equal(revokeClientPermission(permission.id, admin.id), true);
    assert.equal(resolveProjectAccessBySlug('helios-sovereign-cloud', null, [permission.id]).state, 'FORBIDDEN_RESTRICTED');
  });

  it('validates media magic bytes and blocks disguised SVG/HTML payloads', () => {
    const fakePng = Buffer.from('<svg onload="alert(1)"></svg>', 'utf8');
    assert.throws(() => validateAndSaveMediaBuffer(fakePng, 'image/png'));

    const validPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const saved = validateAndSaveMediaBuffer(validPng, 'image/png');
    assert.ok(saved.filename.endsWith('.png'));
    assert.equal(fs.existsSync(saved.storagePath), true);
  });

  it('supports publishing lifecycle transitions, client user creation, inquiries, and rate limits', () => {
    const admin = toSafe(findUserByEmail('admin@solvark.studio')!);
    const cat = createCategory(
      { name: 'Cloud Systems', slug: 'cloud-systems', description: 'Distributed systems', sort_order: 9 },
      admin.id
    );

    const draft = createProject(
      {
        title: 'Pulse Observability',
        slug: 'pulse-observability',
        client_name: 'Pulse Inc',
        industry: 'DevTools',
        year: 2026,
        summary: 'High-cardinality distributed tracing console for microservices.',
        challenge: 'Trace cardinality overwhelmed legacy time-series dashboards.',
        solution: 'Columnar trace sampling engine with instant flamegraph navigation.',
        deliverables: ['Trace UI'],
        tech_stack: ['TypeScript'],
        metrics: [],
        category_id: cat.id,
        tags: ['Observability'],
        is_featured: false,
        display_order: 30,
        status: 'DRAFT',
        visibility: 'PUBLIC',
      },
      admin.id
    );

    assert.equal(resolveProjectAccessBySlug('pulse-observability', null, []).state, 'NOT_FOUND');
    patchProjectControls(draft.id, { status: 'PUBLISHED' }, admin.id);
    assert.equal(resolveProjectAccessBySlug('pulse-observability', null, []).state, 'ALLOWED');
    patchProjectControls(draft.id, { status: 'ARCHIVED' }, admin.id);
    assert.equal(resolveProjectAccessBySlug('pulse-observability', null, []).state, 'NOT_FOUND');

    const newClient = createClientUser(
      { name: 'Priya Nair', email: 'priya@helios.example', company: 'Helios', password: 'ClientPassword#1' },
      admin.id
    );
    assert.equal(newClient.role, 'CLIENT');

    const inq = createInquiry({
      name: 'Rohan Mehta',
      email: 'rohan@enterprise.in',
      company: 'Apex Corp',
      budget_range: '$60k+',
      project_type: 'Web Platform',
      message: 'Need a security-hardened enterprise portal built on Next.js.',
    });
    assert.equal(updateInquiryStatus(inq.id, 'REVIEWED', admin.id), true);

    assert.equal(inquirySchema.safeParse({ name: 'A', email: 'bad', project_type: 'Web', message: 'short' }).success, false);
    assert.equal(projectWriteSchema.safeParse({ title: 'ab', slug: 'INVALID SLUG' }).success, false);

    const stats = getAdminDashboardStats();
    assert.ok(stats.totalProjects >= 8);
    assert.ok(listAuditLogsAdmin(10).length > 0);

    resetRateLimitsForTests();
    for (let i = 0; i < 3; i++) assert.equal(checkRateLimit('test:ip', 3, 60_000).allowed, true);
    assert.equal(checkRateLimit('test:ip', 3, 60_000).allowed, false);
  });

  it('resolves serverless temp storage and reads bundled seed media safely', () => {
    const prevVercel = process.env.VERCEL;
    const prevDb = process.env.SOLVARK_DB_PATH;
    const prevUploads = process.env.SOLVARK_UPLOADS_DIR;
    try {
      process.env.VERCEL = '1';
      delete process.env.SOLVARK_DB_PATH;
      delete process.env.SOLVARK_UPLOADS_DIR;
      assert.equal(resolveDbPath(), path.join(os.tmpdir(), 'solvark.db'));
      assert.equal(resolveUploadsDir(), path.join(os.tmpdir(), 'solvark-uploads'));

      const bundled = readSafeMediaFile('/nonexistent/seed-finledger-1.png');
      assert.ok(bundled && bundled.length > 1000, 'bundled seed image should load from read-only data/uploads fallback');
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevDb !== undefined) process.env.SOLVARK_DB_PATH = prevDb;
      if (prevUploads !== undefined) process.env.SOLVARK_UPLOADS_DIR = prevUploads;
    }
  });
});
