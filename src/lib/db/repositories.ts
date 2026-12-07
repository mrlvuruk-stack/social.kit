import crypto from 'node:crypto';
import { getDb } from './connection';
import type {
  AuditLog,
  Category,
  ClientPermission,
  Inquiry,
  InquiryStatus,
  MediaAsset,
  Project,
  ProjectMediaItem,
  ProjectMetric,
  ProjectStatus,
  ProjectVisibility,
  SafeUser,
  User,
} from './types';
import { generateToken, hashPassword, sha256 } from '@/lib/auth/crypto';

function plain<T extends object>(row: T): T {
  return { ...row };
}
function plainAll<T extends object>(rows: T[]): T[] {
  return rows.map((r) => ({ ...r }));
}

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

interface RawProjectRow {
  id: string;
  title: string;
  slug: string;
  client_name: string;
  industry: string;
  year: number;
  summary: string;
  challenge: string;
  solution: string;
  deliverables_json: string;
  tech_stack_json: string;
  metrics_json: string;
  live_url: string | null;
  repo_url: string | null;
  cover_image_id: string | null;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  tags_json: string;
  is_featured: number;
  display_order: number;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

function hydrateProject(row: RawProjectRow, gallery?: ProjectMediaItem[]): Project {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    client_name: row.client_name,
    industry: row.industry,
    year: row.year,
    summary: row.summary,
    challenge: row.challenge,
    solution: row.solution,
    deliverables: parseJsonArray<string>(row.deliverables_json),
    tech_stack: parseJsonArray<string>(row.tech_stack_json),
    metrics: parseJsonArray<ProjectMetric>(row.metrics_json),
    live_url: row.live_url,
    repo_url: row.repo_url,
    cover_image_id: row.cover_image_id,
    category_id: row.category_id,
    category_name: row.category_name,
    category_slug: row.category_slug,
    tags: parseJsonArray<string>(row.tags_json),
    is_featured: row.is_featured === 1,
    display_order: row.display_order,
    status: row.status,
    visibility: row.visibility,
    published_at: row.published_at,
    seo_title: row.seo_title,
    seo_description: row.seo_description,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    gallery,
  };
}

export function getProjectMedia(projectId: string): ProjectMediaItem[] {
  const db = getDb();
  return plainAll(db
    .prepare(
      `SELECT pm.id, pm.project_id, pm.media_id, pm.caption, pm.media_type, pm.aspect_ratio, pm.sort_order,
              ma.alt_text, ma.mime_type
       FROM project_media pm
       JOIN media_assets ma ON ma.id = pm.media_id
       WHERE pm.project_id = ?
       ORDER BY pm.sort_order ASC, pm.id ASC`
    )
    .all(projectId) as unknown as ProjectMediaItem[]);
}

export function listCategoriesWithCounts(): Category[] {
  const db = getDb();
  return plainAll(db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.sort_order, c.created_at,
              COUNT(CASE WHEN p.status = 'PUBLISHED' AND p.visibility = 'PUBLIC' THEN 1 END) AS project_count
       FROM categories c
       LEFT JOIN projects p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as unknown as Category[]);
}

export function listPublicProjects(filters?: {
  categorySlug?: string;
  tag?: string;
  search?: string;
}): Project[] {
  const db = getDb();
  const where: string[] = ["p.status = 'PUBLISHED'", "p.visibility = 'PUBLIC'"];
  const params: (string | number)[] = [];

  if (filters?.categorySlug && filters.categorySlug !== 'all') {
    where.push('c.slug = ?');
    params.push(filters.categorySlug);
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const q = `%${filters.search.trim()}%`;
    where.push('(p.title LIKE ? OR p.client_name LIKE ? OR p.summary LIKE ? OR p.industry LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM projects p
       JOIN categories c ON c.id = p.category_id
       WHERE ${where.join(' AND ')}
       ORDER BY p.is_featured DESC, p.display_order ASC, p.published_at DESC, p.created_at DESC`
    )
    .all(...params) as unknown as RawProjectRow[];

  let hydrated = rows.map((r) => hydrateProject(r, getProjectMedia(r.id)));
  if (filters?.tag && filters.tag !== 'all') {
    const targetTag = filters.tag.toLowerCase();
    hydrated = hydrated.filter((p) => p.tags.some((t) => t.toLowerCase() === targetTag));
  }
  return hydrated;
}

export function hasActivePermissionForProject(
  projectId: string,
  user: SafeUser | null,
  grantIds: string[]
): boolean {
  if (user && (user.role === 'ADMIN' || user.role === 'EDITOR')) {
    return true;
  }
  const db = getDb();
  if (user && user.role === 'CLIENT') {
    const userPerm = db
      .prepare(
        `SELECT id FROM client_project_permissions
         WHERE project_id = ?
           AND user_id = ?
           AND revoked_at IS NULL
           AND (expires_at IS NULL OR expires_at > datetime('now'))
         LIMIT 1`
      )
      .get(projectId, user.id) as { id: string } | undefined;
    if (userPerm) return true;
  }
  if (grantIds.length > 0) {
    const placeholders = grantIds.map(() => '?').join(', ');
    const scopedPerm = db
      .prepare(
        `SELECT id FROM client_project_permissions
         WHERE project_id = ?
           AND id IN (${placeholders})
           AND revoked_at IS NULL
           AND (expires_at IS NULL OR expires_at > datetime('now'))
         LIMIT 1`
      )
      .get(projectId, ...grantIds) as { id: string } | undefined;
    if (scopedPerm) return true;
  }
  return false;
}

export type ProjectSlugResolution =
  | { state: 'NOT_FOUND' }
  | { state: 'FORBIDDEN_RESTRICTED'; projectId: string; slug: string }
  | { state: 'ALLOWED'; project: Project; isAdminPreview: boolean };

export function resolveProjectAccessBySlug(
  slug: string,
  user: SafeUser | null,
  grantIds: string[]
): ProjectSlugResolution {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM projects p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ?
       LIMIT 1`
    )
    .get(slug) as RawProjectRow | undefined;

  if (!row) return { state: 'NOT_FOUND' };

  const isAdmin = Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'));
  if (row.status !== 'PUBLISHED') {
    if (!isAdmin) return { state: 'NOT_FOUND' };
    return {
      state: 'ALLOWED',
      project: hydrateProject(row, getProjectMedia(row.id)),
      isAdminPreview: true,
    };
  }

  if (row.visibility === 'PUBLIC') {
    return {
      state: 'ALLOWED',
      project: hydrateProject(row, getProjectMedia(row.id)),
      isAdminPreview: false,
    };
  }

  if (hasActivePermissionForProject(row.id, user, grantIds)) {
    return {
      state: 'ALLOWED',
      project: hydrateProject(row, getProjectMedia(row.id)),
      isAdminPreview: false,
    };
  }

  return { state: 'FORBIDDEN_RESTRICTED', projectId: row.id, slug: row.slug };
}

export function resolveMediaAccess(
  mediaId: string,
  user: SafeUser | null,
  grantIds: string[]
): { allowed: boolean; asset: MediaAsset | null } {
  const db = getDb();
  const asset = db
    .prepare('SELECT * FROM media_assets WHERE id = ? LIMIT 1')
    .get(mediaId) as MediaAsset | undefined;
  if (!asset) return { allowed: false, asset: null };

  const isAdmin = Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'));
  if (isAdmin) return { allowed: true, asset: plain(asset) };

  // Find projects referencing this media (either cover or gallery)
  const linked = db
    .prepare(
      `SELECT DISTINCT p.id, p.status, p.visibility
       FROM projects p
       LEFT JOIN project_media pm ON pm.project_id = p.id
       WHERE p.cover_image_id = ? OR pm.media_id = ?`
    )
    .all(mediaId, mediaId) as { id: string; status: ProjectStatus; visibility: ProjectVisibility }[];

  if (asset.is_restricted === 0 && linked.some((p) => p.status === 'PUBLISHED' && p.visibility === 'PUBLIC')) {
    return { allowed: true, asset: plain(asset) };
  }

  // Restricted or non-public: check if user/grant has permission to any published restricted project using this asset
  for (const proj of linked) {
    if (proj.status === 'PUBLISHED' && hasActivePermissionForProject(proj.id, user, grantIds)) {
      return { allowed: true, asset };
    }
  }

  return { allowed: false, asset };
}

export function listClientAssignedProjects(user: SafeUser | null, grantIds: string[]): Project[] {
  const db = getDb();
  const projectsMap = new Map<string, RawProjectRow>();

  if (user && (user.role === 'ADMIN' || user.role === 'EDITOR')) {
    const rows = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM projects p
         JOIN categories c ON c.id = p.category_id
         WHERE p.visibility = 'CLIENT_RESTRICTED'
         ORDER BY p.updated_at DESC`
      )
      .all() as unknown as RawProjectRow[];
    rows.forEach((r) => projectsMap.set(r.id, r));
  } else {
    if (user && user.role === 'CLIENT') {
      const rows = db
        .prepare(
          `SELECT DISTINCT p.*, c.name AS category_name, c.slug AS category_slug
           FROM projects p
           JOIN categories c ON c.id = p.category_id
           JOIN client_project_permissions cpp ON cpp.project_id = p.id
           WHERE p.status = 'PUBLISHED'
             AND p.visibility = 'CLIENT_RESTRICTED'
             AND cpp.user_id = ?
             AND cpp.revoked_at IS NULL
             AND (cpp.expires_at IS NULL OR cpp.expires_at > datetime('now'))
           ORDER BY p.updated_at DESC`
        )
        .all(user.id) as unknown as RawProjectRow[];
      rows.forEach((r) => projectsMap.set(r.id, r));
    }
    if (grantIds.length > 0) {
      const placeholders = grantIds.map(() => '?').join(', ');
      const rows = db
        .prepare(
          `SELECT DISTINCT p.*, c.name AS category_name, c.slug AS category_slug
           FROM projects p
           JOIN categories c ON c.id = p.category_id
           JOIN client_project_permissions cpp ON cpp.project_id = p.id
           WHERE p.status = 'PUBLISHED'
             AND p.visibility = 'CLIENT_RESTRICTED'
             AND cpp.id IN (${placeholders})
             AND cpp.revoked_at IS NULL
             AND (cpp.expires_at IS NULL OR cpp.expires_at > datetime('now'))
           ORDER BY p.updated_at DESC`
        )
        .all(...grantIds) as unknown as RawProjectRow[];
      rows.forEach((r) => projectsMap.set(r.id, r));
    }
  }

  return Array.from(projectsMap.values()).map((r) => hydrateProject(r, getProjectMedia(r.id)));
}

// --- Admin Queries & Mutations ---

export function listAllProjectsAdmin(statusFilter?: string): Project[] {
  const db = getDb();
  const where = statusFilter && statusFilter !== 'ALL' ? 'WHERE p.status = ?' : '';
  const rows = (where
    ? db
        .prepare(
          `SELECT p.*, c.name AS category_name, c.slug AS category_slug
           FROM projects p
           JOIN categories c ON c.id = p.category_id
           ${where}
           ORDER BY p.is_featured DESC, p.display_order ASC, p.updated_at DESC`
        )
        .all(statusFilter!)
    : db
        .prepare(
          `SELECT p.*, c.name AS category_name, c.slug AS category_slug
           FROM projects p
           JOIN categories c ON c.id = p.category_id
           ORDER BY p.is_featured DESC, p.display_order ASC, p.updated_at DESC`
        )
        .all()) as unknown as RawProjectRow[];

  return rows.map((r) => hydrateProject(r, getProjectMedia(r.id)));
}

export function getProjectByIdAdmin(id: string): Project | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM projects p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? LIMIT 1`
    )
    .get(id) as RawProjectRow | undefined;
  if (!row) return null;
  return hydrateProject(row, getProjectMedia(row.id));
}

export interface ProjectInputData {
  title: string;
  slug: string;
  client_name: string;
  industry: string;
  year: number;
  summary: string;
  challenge: string;
  solution: string;
  deliverables: string[];
  tech_stack: string[];
  metrics: ProjectMetric[];
  live_url?: string | null;
  repo_url?: string | null;
  cover_image_id?: string | null;
  category_id: string;
  tags: string[];
  is_featured: boolean;
  display_order: number;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  seo_title?: string | null;
  seo_description?: string | null;
  gallery?: Array<{
    media_id: string;
    caption?: string | null;
    media_type: 'IMAGE' | 'VIDEO';
    aspect_ratio: string;
    sort_order: number;
  }>;
}

function syncMediaRestrictionFlags(mediaIds: string[], isRestricted: boolean): void {
  if (mediaIds.length === 0) return;
  const db = getDb();
  const val = isRestricted ? 1 : 0;
  const stmt = db.prepare('UPDATE media_assets SET is_restricted = ? WHERE id = ?');
  for (const mid of mediaIds) {
    stmt.run(val, mid);
  }
}

export function createProject(data: ProjectInputData, actorUserId: string): Project {
  const db = getDb();
  const id = crypto.randomUUID();
  const publishedAt = data.status === 'PUBLISHED' ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null;

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO projects (
        id, title, slug, client_name, industry, year, summary, challenge, solution,
        deliverables_json, tech_stack_json, metrics_json, live_url, repo_url,
        cover_image_id, category_id, tags_json, is_featured, display_order,
        status, visibility, published_at, seo_title, seo_description, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      data.title,
      data.slug,
      data.client_name,
      data.industry,
      data.year,
      data.summary,
      data.challenge,
      data.solution,
      JSON.stringify(data.deliverables),
      JSON.stringify(data.tech_stack),
      JSON.stringify(data.metrics),
      data.live_url || null,
      data.repo_url || null,
      data.cover_image_id || null,
      data.category_id,
      JSON.stringify(data.tags),
      data.is_featured ? 1 : 0,
      data.display_order,
      data.status,
      data.visibility,
      publishedAt,
      data.seo_title || null,
      data.seo_description || null,
      actorUserId
    );

    const mediaIds: string[] = [];
    if (data.cover_image_id) mediaIds.push(data.cover_image_id);
    if (data.gallery && data.gallery.length > 0) {
      const insertMedia = db.prepare(
        'INSERT INTO project_media (id, project_id, media_id, caption, media_type, aspect_ratio, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      data.gallery.forEach((item, idx) => {
        insertMedia.run(
          crypto.randomUUID(),
          id,
          item.media_id,
          item.caption || null,
          item.media_type,
          item.aspect_ratio,
          item.sort_order ?? idx
        );
        mediaIds.push(item.media_id);
      });
    }

    syncMediaRestrictionFlags(mediaIds, data.visibility === 'CLIENT_RESTRICTED' || data.status !== 'PUBLISHED');
    writeAuditLog(actorUserId, 'PROJECT_CREATED', 'project', id, { slug: data.slug, status: data.status });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getProjectByIdAdmin(id)!;
}

export function updateProject(id: string, data: ProjectInputData, actorUserId: string): Project | null {
  const db = getDb();
  const existing = getProjectByIdAdmin(id);
  if (!existing) return null;

  const publishedAt =
    data.status === 'PUBLISHED'
      ? existing.published_at || new Date().toISOString().replace('T', ' ').slice(0, 19)
      : existing.published_at;

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE projects SET
        title = ?, slug = ?, client_name = ?, industry = ?, year = ?, summary = ?,
        challenge = ?, solution = ?, deliverables_json = ?, tech_stack_json = ?, metrics_json = ?,
        live_url = ?, repo_url = ?, cover_image_id = ?, category_id = ?, tags_json = ?,
        is_featured = ?, display_order = ?, status = ?, visibility = ?, published_at = ?,
        seo_title = ?, seo_description = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      data.title,
      data.slug,
      data.client_name,
      data.industry,
      data.year,
      data.summary,
      data.challenge,
      data.solution,
      JSON.stringify(data.deliverables),
      JSON.stringify(data.tech_stack),
      JSON.stringify(data.metrics),
      data.live_url || null,
      data.repo_url || null,
      data.cover_image_id || null,
      data.category_id,
      JSON.stringify(data.tags),
      data.is_featured ? 1 : 0,
      data.display_order,
      data.status,
      data.visibility,
      publishedAt,
      data.seo_title || null,
      data.seo_description || null,
      id
    );

    const mediaIds: string[] = [];
    if (data.cover_image_id) mediaIds.push(data.cover_image_id);
    if (data.gallery) {
      db.prepare('DELETE FROM project_media WHERE project_id = ?').run(id);
      const insertMedia = db.prepare(
        'INSERT INTO project_media (id, project_id, media_id, caption, media_type, aspect_ratio, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      data.gallery.forEach((item, idx) => {
        insertMedia.run(
          crypto.randomUUID(),
          id,
          item.media_id,
          item.caption || null,
          item.media_type,
          item.aspect_ratio,
          item.sort_order ?? idx
        );
        mediaIds.push(item.media_id);
      });
    } else {
      getProjectMedia(id).forEach((m) => mediaIds.push(m.media_id));
    }

    syncMediaRestrictionFlags(mediaIds, data.visibility === 'CLIENT_RESTRICTED' || data.status !== 'PUBLISHED');
    writeAuditLog(actorUserId, 'PROJECT_UPDATED', 'project', id, { slug: data.slug, status: data.status, visibility: data.visibility });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getProjectByIdAdmin(id);
}

export function patchProjectControls(
  id: string,
  patch: {
    status?: ProjectStatus;
    visibility?: ProjectVisibility;
    is_featured?: boolean;
    display_order?: number;
  },
  actorUserId: string
): Project | null {
  const db = getDb();
  const existing = getProjectByIdAdmin(id);
  if (!existing) return null;

  const nextStatus = patch.status ?? existing.status;
  const nextVisibility = patch.visibility ?? existing.visibility;
  const nextFeatured = patch.is_featured ?? existing.is_featured;
  const nextOrder = patch.display_order ?? existing.display_order;
  const nextPublishedAt =
    nextStatus === 'PUBLISHED'
      ? existing.published_at || new Date().toISOString().replace('T', ' ').slice(0, 19)
      : existing.published_at;

  db.prepare(
    `UPDATE projects SET status = ?, visibility = ?, is_featured = ?, display_order = ?, published_at = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextStatus, nextVisibility, nextFeatured ? 1 : 0, nextOrder, nextPublishedAt, id);

  const mediaIds = getProjectMedia(id).map((m) => m.media_id);
  if (existing.cover_image_id) mediaIds.push(existing.cover_image_id);
  syncMediaRestrictionFlags(mediaIds, nextVisibility === 'CLIENT_RESTRICTED' || nextStatus !== 'PUBLISHED');
  writeAuditLog(actorUserId, 'PROJECT_CONTROLS_UPDATED', 'project', id, patch);

  return getProjectByIdAdmin(id);
}

export function deleteProject(id: string, actorUserId: string): boolean {
  const db = getDb();
  const existing = getProjectByIdAdmin(id);
  if (!existing) return false;
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  writeAuditLog(actorUserId, 'PROJECT_DELETED', 'project', id, { slug: existing.slug });
  return true;
}

export function listCategoriesAdmin(): Category[] {
  const db = getDb();
  return plainAll(db
    .prepare(
      `SELECT c.*, COUNT(p.id) AS project_count
       FROM categories c
       LEFT JOIN projects p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as unknown as Category[]);
}

export function createCategory(
  data: { name: string; slug: string; description?: string | null; sort_order: number },
  actorUserId: string
): Category {
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)').run(
    id,
    data.name,
    data.slug,
    data.description || null,
    data.sort_order
  );
  writeAuditLog(actorUserId, 'CATEGORY_CREATED', 'category', id, { slug: data.slug });
  return plain(db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as unknown as Category);
}

export function updateCategory(
  id: string,
  data: { name: string; slug: string; description?: string | null; sort_order: number },
  actorUserId: string
): Category | null {
  const db = getDb();
  const res = db
    .prepare('UPDATE categories SET name = ?, slug = ?, description = ?, sort_order = ? WHERE id = ?')
    .run(data.name, data.slug, data.description || null, data.sort_order, id);
  if (res.changes === 0) return null;
  writeAuditLog(actorUserId, 'CATEGORY_UPDATED', 'category', id, { slug: data.slug });
  return plain(db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as unknown as Category);
}

export function deleteCategory(id: string, actorUserId: string): { ok: boolean; reason?: string } {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM projects WHERE category_id = ?').get(id) as { cnt: number };
  if (countRow.cnt > 0) {
    return { ok: false, reason: 'Category still contains projects. Reassign or remove them first.' };
  }
  const res = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (res.changes === 0) return { ok: false, reason: 'Category not found.' };
  writeAuditLog(actorUserId, 'CATEGORY_DELETED', 'category', id, {});
  return { ok: true };
}

export function insertMediaAsset(asset: {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  alt_text: string;
  is_restricted: boolean;
  uploaded_by: string;
}): MediaAsset {
  const db = getDb();
  db.prepare(
    `INSERT INTO media_assets (id, filename, original_name, mime_type, size_bytes, storage_path, alt_text, is_restricted, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    asset.id,
    asset.filename,
    asset.original_name,
    asset.mime_type,
    asset.size_bytes,
    asset.storage_path,
    asset.alt_text,
    asset.is_restricted ? 1 : 0,
    asset.uploaded_by
  );
  return plain(db.prepare('SELECT * FROM media_assets WHERE id = ?').get(asset.id) as unknown as MediaAsset);
}

export function listMediaAssetsAdmin(): MediaAsset[] {
  const db = getDb();
  return plainAll(db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC LIMIT 100').all() as unknown as MediaAsset[]);
}

export function findUserByEmail(email: string): User | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').get(email) as User | undefined;
  return row ? plain(row) : null;
}

export function listClientUsers(): SafeUser[] {
  const db = getDb();
  return plainAll(db
    .prepare(
      `SELECT id, email, name, role, company, is_active, created_at, updated_at
       FROM users WHERE role = 'CLIENT' ORDER BY created_at DESC`
    )
    .all() as unknown as SafeUser[]);
}

export function createClientUser(
  data: { name: string; email: string; company?: string | null; password: string },
  actorUserId: string
): SafeUser {
  const db = getDb();
  const id = crypto.randomUUID();
  const pwHash = hashPassword(data.password);
  db.prepare(
    `INSERT INTO users (id, email, name, password_hash, role, company, is_active)
     VALUES (?, ?, ?, ?, 'CLIENT', ?, 1)`
  ).run(id, data.email.toLowerCase(), data.name, pwHash, data.company || null);
  writeAuditLog(actorUserId, 'CLIENT_USER_CREATED', 'user', id, { email: data.email.toLowerCase() });
  return plain(db
    .prepare('SELECT id, email, name, role, company, is_active, created_at, updated_at FROM users WHERE id = ?')
    .get(id) as unknown as SafeUser);
}

export function listPermissionsAdmin(): ClientPermission[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT cpp.*, p.title AS project_title, p.slug AS project_slug,
              u.email AS user_email, u.name AS user_name
       FROM client_project_permissions cpp
       JOIN projects p ON p.id = cpp.project_id
       LEFT JOIN users u ON u.id = cpp.user_id
       ORDER BY cpp.created_at DESC`
    )
    .all() as unknown as Array<
    Omit<ClientPermission, 'has_passcode' | 'can_download'> & {
      passcode_hash: string | null;
      can_download: number;
    }
  >;

  return rows.map((r) => ({
    id: r.id,
    project_id: r.project_id,
    project_title: r.project_title,
    project_slug: r.project_slug,
    user_id: r.user_id,
    user_email: r.user_email,
    user_name: r.user_name,
    access_label: r.access_label,
    token_hash: r.token_hash,
    has_passcode: Boolean(r.passcode_hash),
    can_download: r.can_download === 1,
    expires_at: r.expires_at,
    revoked_at: r.revoked_at,
    last_accessed_at: r.last_accessed_at,
    access_count: r.access_count,
    granted_by: r.granted_by,
    created_at: r.created_at,
  }));
}

export function grantClientPermission(
  input: {
    project_id: string;
    user_id?: string | null;
    access_label: string;
    mode: 'CLIENT_USER' | 'SCOPED_LINK';
    passcode?: string | null;
    can_download: boolean;
    expires_in_days?: number | null;
  },
  actorUserId: string
): { permission: ClientPermission; rawToken: string | null } {
  const db = getDb();
  const id = crypto.randomUUID();
  const rawToken = input.mode === 'SCOPED_LINK' ? generateToken(24) : null;
  const tokenHash = rawToken ? sha256(rawToken) : null;
  const passcodeHash = input.passcode ? hashPassword(input.passcode) : null;
  const expiresAt = input.expires_in_days
    ? new Date(Date.now() + input.expires_in_days * 86400 * 1000)
        .toISOString()
        .replace('T', ' ')
        .slice(0, 19)
    : null;

  db.prepare(
    `INSERT INTO client_project_permissions (
      id, project_id, user_id, access_label, token_hash, passcode_hash, can_download, expires_at, granted_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.project_id,
    input.mode === 'CLIENT_USER' ? input.user_id || null : null,
    input.access_label,
    tokenHash,
    passcodeHash,
    input.can_download ? 1 : 0,
    expiresAt,
    actorUserId
  );

  writeAuditLog(actorUserId, 'PERMISSION_GRANTED', 'permission', id, {
    project_id: input.project_id,
    mode: input.mode,
    access_label: input.access_label,
  });

  const list = listPermissionsAdmin();
  const found = list.find((p) => p.id === id)!;
  return { permission: found, rawToken };
}

export function revokeClientPermission(permissionId: string, actorUserId: string): boolean {
  const db = getDb();
  const res = db
    .prepare("UPDATE client_project_permissions SET revoked_at = datetime('now') WHERE id = ? AND revoked_at IS NULL")
    .run(permissionId);
  if (res.changes === 0) return false;
  writeAuditLog(actorUserId, 'PERMISSION_REVOKED', 'permission', permissionId, {});
  return true;
}

export function getInviteByRawToken(rawToken: string): {
  id: string;
  project_id: string;
  project_slug: string;
  project_title: string;
  access_label: string;
  passcode_hash: string | null;
  revoked_at: string | null;
  expires_at: string | null;
  project_status: ProjectStatus;
} | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT cpp.id, cpp.project_id, p.slug AS project_slug, p.title AS project_title,
              cpp.access_label, cpp.passcode_hash, cpp.revoked_at, cpp.expires_at,
              p.status AS project_status
       FROM client_project_permissions cpp
       JOIN projects p ON p.id = cpp.project_id
       WHERE cpp.token_hash = ? LIMIT 1`
    )
    .get(sha256(rawToken)) as
    | {
        id: string;
        project_id: string;
        project_slug: string;
        project_title: string;
        access_label: string;
        passcode_hash: string | null;
        revoked_at: string | null;
        expires_at: string | null;
        project_status: ProjectStatus;
      }
    | undefined;
  return row ?? null;
}

export function recordPermissionAccess(permissionId: string): void {
  const db = getDb();
  db.prepare(
    "UPDATE client_project_permissions SET access_count = access_count + 1, last_accessed_at = datetime('now') WHERE id = ?"
  ).run(permissionId);
}

export function createInquiry(input: {
  name: string;
  email: string;
  company?: string | null;
  budget_range?: string | null;
  project_type: string;
  message: string;
}): Inquiry {
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO inquiries (id, name, email, company, budget_range, project_type, message, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'NEW')`
  ).run(
    id,
    input.name,
    input.email,
    input.company || null,
    input.budget_range || null,
    input.project_type,
    input.message
  );
  return plain(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id) as unknown as Inquiry);
}

export function listInquiriesAdmin(): Inquiry[] {
  const db = getDb();
  return plainAll(db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 100').all() as unknown as Inquiry[]);
}

export function updateInquiryStatus(id: string, status: InquiryStatus, actorUserId: string): boolean {
  const db = getDb();
  const res = db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
  if (res.changes === 0) return false;
  writeAuditLog(actorUserId, 'INQUIRY_STATUS_UPDATED', 'inquiry', id, { status });
  return true;
}

export function writeAuditLog(
  actorUserId: string | null,
  action: string,
  targetType: string,
  targetId: string | null,
  metadata: unknown
): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO audit_logs (id, actor_user_id, action, target_type, target_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(crypto.randomUUID(), actorUserId, action, targetType, targetId, JSON.stringify(metadata ?? {}));
}

export function listAuditLogsAdmin(limit = 30): AuditLog[] {
  const db = getDb();
  return plainAll(db
    .prepare(
      `SELECT a.*, u.email AS actor_email
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_user_id
       ORDER BY a.created_at DESC
       LIMIT ?`
    )
    .all(limit) as unknown as AuditLog[]);
}

export function getAdminDashboardStats() {
  const db = getDb();
  const counts = db
    .prepare(
      `SELECT
         COUNT(*) AS total_projects,
         SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) AS published_projects,
         SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft_projects,
         SUM(CASE WHEN visibility = 'CLIENT_RESTRICTED' THEN 1 ELSE 0 END) AS restricted_projects
       FROM projects`
    )
    .get() as {
      total_projects: number;
      published_projects: number;
      draft_projects: number;
      restricted_projects: number;
    };

  const activeGrants = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM client_project_permissions WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > datetime('now'))"
      )
      .get() as { cnt: number }
  ).cnt;

  const newInquiries = (
    db.prepare("SELECT COUNT(*) AS cnt FROM inquiries WHERE status = 'NEW'").get() as { cnt: number }
  ).cnt;

  return {
    totalProjects: counts.total_projects || 0,
    publishedProjects: counts.published_projects || 0,
    draftProjects: counts.draft_projects || 0,
    restrictedProjects: counts.restricted_projects || 0,
    activeGrants,
    newInquiries,
  };
}
