import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from './connection';
import { hashPassword, sha256 } from '@/lib/auth/crypto';
import { resolveBundledSeedUploadsDir, resolveUploadsDir } from '@/lib/media/storage';

function deterministicUuid(key: string): string {
  const bytes = crypto.createHash('sha256').update('solvark-seed:' + key).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

// 1x1 transparent PNG fallback for isolated test environments where pre-rendered PNGs aren't copied
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

function registerAsset(
  filename: string,
  altText: string,
  isRestricted: boolean,
  uploadedBy: string
): string {
  const db = getDb();
  const bundledPath = path.join(resolveBundledSeedUploadsDir(), filename);
  let filePath = bundledPath;
  if (!fs.existsSync(bundledPath)) {
    const uploadsDir = resolveUploadsDir();
    filePath = path.join(uploadsDir, filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, TINY_PNG);
    }
  }
  const stat = fs.statSync(filePath);
  const existing = db.prepare('SELECT id FROM media_assets WHERE filename = ?').get(filename) as
    | { id: string }
    | undefined;
  if (existing) return existing.id;

  const id = deterministicUuid('media:' + filename);
  db.prepare(
    `INSERT INTO media_assets (id, filename, original_name, mime_type, size_bytes, storage_path, alt_text, is_restricted, uploaded_by)
     VALUES (?, ?, ?, 'image/png', ?, ?, ?, ?, ?)`
  ).run(id, filename, filename, stat.size, filePath, altText, isRestricted ? 1 : 0, uploadedBy);
  return id;
}

export function ensureSeeded(): void {
  const db = getDb();
  const userCount = (db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }).cnt;
  if (userCount > 0) return;

  const adminEmail = (process.env.SOLVARK_ADMIN_EMAIL || 'admin@solvark.studio').toLowerCase();
  const adminPassword = process.env.SOLVARK_ADMIN_PASSWORD || 'Solvark!Admin#2026';
  const adminId = deterministicUuid('user:' + adminEmail);
  const clientId = deterministicUuid('user:client@meridian.example');

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, company, is_active)
       VALUES (?, ?, ?, ?, 'ADMIN', 'SOLVARK', 1)`
    ).run(adminId, adminEmail, 'SOLVARK Principal Admin', hashPassword(adminPassword));

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, company, is_active)
       VALUES (?, ?, ?, ?, 'CLIENT', 'Meridian Capital Partners', 1)`
    ).run(clientId, 'client@meridian.example', 'Meridian Stakeholder', hashPassword('Meridian!Client#2026'));

    const categories = [
      { id: deterministicUuid('cat:web-platforms'), name: 'Web Platforms', slug: 'web-platforms', description: 'High-throughput SaaS consoles, operational portals, and distributed web infrastructure.', sort_order: 1 },
      { id: deterministicUuid('cat:product-engineering'), name: 'Product Engineering', slug: 'product-engineering', description: 'Full-stack operational applications, mobile companions, and telemetry pipelines.', sort_order: 2 },
      { id: deterministicUuid('cat:digital-commerce'), name: 'Digital Commerce', slug: 'digital-commerce', description: 'Composable storefronts, regional checkout routing, and inventory architecture.', sort_order: 3 },
      { id: deterministicUuid('cat:brand-systems'), name: 'Brand Systems', slug: 'brand-systems', description: 'Design systems, typographic architecture, and digital monographs.', sort_order: 4 },
      { id: deterministicUuid('cat:enterprise-security'), name: 'Enterprise Security', slug: 'enterprise-security', description: 'Zero-trust deal rooms, compliance workflows, and permission-scoped workspaces.', sort_order: 5 },
      { id: deterministicUuid('cat:ai-automation'), name: 'AI & Automation', slug: 'ai-automation', description: 'Human-in-the-loop agent orchestration and deterministic workflow tooling.', sort_order: 6 },
    ];

    const catBySlug = new Map<string, string>();
    const insertCat = db.prepare(
      'INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of categories) {
      insertCat.run(c.id, c.name, c.slug, c.description, c.sort_order);
      catBySlug.set(c.slug, c.id);
    }

    const seedProjects = [
      {
        title: 'FinLedger Treasury OS',
        slug: 'finledger-treasury-os',
        client_name: 'FinLedger APAC',
        industry: 'B2B FinTech & Treasury',
        year: 2026,
        category_slug: 'web-platforms',
        is_featured: true,
        display_order: 1,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        summary: 'Real-time multi-currency liquidity console and automated ISO 20022 reconciliation engine serving cross-border finance teams in Mumbai and Singapore.',
        challenge: 'Finance controllers spent four days each month reconciling bank statements across fourteen subsidiaries in INR, SGD, and USD due to fragmented regional banking feeds and manual spreadsheet merges.',
        solution: 'SOLVARK architected a unified event-sourced treasury ledger with deterministic sweep rules, cryptographic dual-approver workflows, and instant bank-statement parsing.',
        deliverables: ['System Architecture', 'Treasury Web Console', 'FX Policy Engine', 'Audit Ledger API'],
        tech_stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Event Sourcing', 'ISO 20022'],
        metrics: [
          { label: 'Settlement Rails', value: 'INR · SGD · USD' },
          { label: 'Reconciliation SLA', value: '< 180 Seconds' },
          { label: 'Approval Model', value: '2-of-3 Quorum' }
        ],
        live_url: 'https://finledger.example.com',
        tags: ['FinTech', 'Enterprise', 'Design System'],
        files: [
          { file: 'seed-finledger-1.png', alt: 'FinLedger multi-currency cash position console', caption: 'Real-time cross-border liquidity and ledger reconciliation view.' },
          { file: 'seed-finledger-2.png', alt: 'FinLedger automated treasury sweep rule builder', caption: 'Dual-signature FX threshold routing policy interface.' },
          { file: 'seed-finledger-3.png', alt: 'FinLedger immutable audit and ISO 20022 proof inspector', caption: 'Line-by-line ISO 20022 verification and custody sign-off trail.' }
        ]
      },
      {
        title: 'Kinetix Fleet Telemetry',
        slug: 'kinetix-fleet-telemetry',
        client_name: 'Kinetix Cold Chain',
        industry: 'Logistics & IoT Telemetry',
        year: 2026,
        category_slug: 'product-engineering',
        is_featured: true,
        display_order: 2,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        summary: 'Sub-second thermal telemetry dispatch platform and offline-resilient driver companion spanning 1,400 refrigerated corridors across India.',
        challenge: 'Pharmaceutical shipments suffered delayed spoilage alerts along low-connectivity highway corridors because dispatchers lacked unified cab-to-cloud sensor telemetry.',
        solution: 'Engineered a streaming MQTT-to-WebSocket dispatch interface paired with a high-contrast offline-first mobile delivery app that buffers thermal signatures and syncs automatically at depot checkpoints.',
        deliverables: ['Dispatch Web Control', 'Driver Companion App', 'Thermal Escalation Engine'],
        tech_stack: ['React', 'TypeScript', 'WebSockets', 'Edge Telemetry', 'Offline Sync'],
        metrics: [
          { label: 'Active Fleet Scope', value: '1,400 Units' },
          { label: 'Thermal Threshold', value: '2.0°C – 8.0°C' },
          { label: 'Sync Resilience', value: 'Offline Queue' }
        ],
        live_url: 'https://kinetix.example.com',
        tags: ['Telemetry', 'Mobile', 'Operations'],
        files: [
          { file: 'seed-kinetix-1.png', alt: 'Kinetix live highway corridor thermal telemetry map', caption: 'NH-48 Mumbai to Pune cold-chain corridor monitor.' },
          { file: 'seed-kinetix-2.png', alt: 'Kinetix driver offline proof of delivery mobile interface', caption: 'High-contrast cab UI for depot seal verification.' },
          { file: 'seed-kinetix-3.png', alt: 'Kinetix predictive door-seal alert triage feed', caption: 'Automated escalation workflow for thermal anomalies.' }
        ]
      },
      {
        title: 'Vela Commerce Architecture',
        slug: 'vela-commerce-architecture',
        client_name: 'Vela Acoustic Hardware',
        industry: 'Direct-to-Consumer Hardware',
        year: 2025,
        category_slug: 'digital-commerce',
        is_featured: false,
        display_order: 3,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        summary: 'Composable edge storefront and regional fulfillment routing engine built for direct-to-consumer acoustic hardware across India, Singapore, and EU hubs.',
        challenge: 'Legacy monolithic checkout templates caused 3.8-second mobile render delays and mismatched regional GST/VAT tax calculation across three fulfillment warehouses.',
        solution: 'Built a headless Next.js storefront backed by edge-cached inventory graphs, live hub stock visibility, and instant regional duty/tax computation across UPI, SEPA, and card rails.',
        deliverables: ['Composable Storefront', 'Regional Tax Engine', 'Warehouse Routing API'],
        tech_stack: ['Next.js', 'Edge Cache', 'TypeScript', 'Stripe & UPI'],
        metrics: [
          { label: 'Fulfillment Hubs', value: 'BLR · SG · RTM' },
          { label: 'Cumulative Layout Shift', value: '0.00' },
          { label: 'Interaction Latency', value: '34 ms INP' }
        ],
        live_url: 'https://vela-audio.example.com',
        tags: ['Commerce', 'Performance', 'Global'],
        files: [
          { file: 'seed-vela-1.png', alt: 'Vela studio monitor storefront configuration view', caption: 'Edge-rendered hardware configurator with live hub inventory.' },
          { file: 'seed-vela-2.png', alt: 'Vela multi-region GST and VAT checkout engine', caption: 'Dynamic regional tax and same-day courier routing.' },
          { file: 'seed-vela-3.png', alt: 'Vela Core Web Vitals performance telemetry card', caption: 'Verified edge cache hit ratio and interaction metrics.' }
        ]
      },
      {
        title: 'Aether Clinical Portal',
        slug: 'aether-clinical-portal',
        client_name: 'Aether Health Network',
        industry: 'Healthcare Infrastructure',
        year: 2025,
        category_slug: 'product-engineering',
        is_featured: false,
        display_order: 4,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        summary: 'Accessible patient intake orchestration, diagnostic scheduling, and granular consent vault uniting twelve clinical specialties.',
        challenge: 'Clinicians navigated disjointed PDF lab reports while patients struggled with mobile-unfriendly intake forms and opaque diagnostic consent sharing.',
        solution: 'Designed and built a WCAG AA multilingual patient portal and structured HL7 FHIR clinician handoff board featuring explicit per-record consent revocation.',
        deliverables: ['Patient Intake Flow', 'Clinician Handoff UI', 'Consent Ledger'],
        tech_stack: ['React', 'TypeScript', 'HL7 FHIR', 'WCAG AA'],
        metrics: [
          { label: 'Clinical Specialties', value: '12 Wings' },
          { label: 'Accessibility Target', value: 'WCAG 2.1 AA' },
          { label: 'Record Standard', value: 'HL7 FHIR' }
        ],
        live_url: null,
        tags: ['Healthcare', 'Accessibility', 'Compliance'],
        files: [
          { file: 'seed-aether-1.png', alt: 'Aether diagnostic workflow clinician handoff board', caption: 'Real-time specialty queue and HL7 FHIR stream status.' },
          { file: 'seed-aether-2.png', alt: 'Aether multilingual patient diagnostic booking flow', caption: 'Accessible appointment window picker across regional clinics.' },
          { file: 'seed-aether-3.png', alt: 'Aether patient consent and record vault controls', caption: 'Granular scope toggles for lab and pharmacy access.' }
        ]
      },
      {
        title: 'Norden Spatial Identity',
        slug: 'norden-spatial-identity',
        client_name: 'Norden Timber Collective',
        industry: 'Civic Architecture',
        year: 2025,
        category_slug: 'brand-systems',
        is_featured: false,
        display_order: 5,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        summary: 'Modular Swiss typographic identity, campus wayfinding system, and searchable architectural archive for a cross-continental timber studio.',
        challenge: 'The collective operated between Oslo and Bengaluru without a unified visual language linking physical civic signage with their digital monograph.',
        solution: 'Crafted a high-contrast proportional grid system spanning physical engraved aluminum wayfinding plates and an interactive digital project ledger.',
        deliverables: ['Visual Identity System', 'Campus Wayfinding Spec', 'Digital Monograph'],
        tech_stack: ['Design Tokens', 'Editorial Grid', 'Next.js'],
        metrics: [
          { label: 'Studios Unified', value: 'Oslo · BLR' },
          { label: 'Grid System', value: '12-Column Swiss' },
          { label: 'Scope', value: 'Digital + Spatial' }
        ],
        live_url: 'https://norden-timber.example.com',
        tags: ['Identity', 'Editorial', 'Architecture'],
        files: [
          { file: 'seed-norden-1.png', alt: 'Norden architectural typographic proportion specimen', caption: 'Swiss editorial typography and structural timber metrics.' },
          { file: 'seed-norden-2.png', alt: 'Norden engraved campus wayfinding signage specification', caption: 'High-contrast directional architecture module.' },
          { file: 'seed-norden-3.png', alt: 'Norden interactive project ledger index', caption: 'Filterable archive index across civic structures.' }
        ]
      },
      {
        title: 'Meridian Deal Room',
        slug: 'meridian-deal-room',
        client_name: 'Meridian Capital Partners',
        industry: 'Private Equity & M&A',
        year: 2026,
        category_slug: 'enterprise-security',
        is_featured: false,
        display_order: 6,
        status: 'PUBLISHED',
        visibility: 'CLIENT_RESTRICTED',
        summary: 'Zero-trust virtual data room engineered for cross-border institutional diligence with dynamic watermarking and instant stakeholder revocation.',
        challenge: 'Institutional LPs needed frictionless access to confidential deal memoranda without risking unmonitored file forwarding or leaked static media URLs.',
        solution: 'SOLVARK implemented scoped cryptographic invite tokens, server-enforced media streaming gates, and live audit logs allowing deal leads to revoke external advisors in one click.',
        deliverables: ['Zero-Trust Data Room', 'Permission Matrix', 'Audit Telemetry'],
        tech_stack: ['Next.js', 'Scoped HMAC Tokens', 'Private Asset Streaming', 'Audit Logs'],
        metrics: [
          { label: 'Visibility Mode', value: 'Client Restricted' },
          { label: 'Revocation Latency', value: 'Immediate' },
          { label: 'Media Isolation', value: 'Server-Gated' }
        ],
        live_url: null,
        tags: ['NDA', 'Security', 'Private Portal'],
        files: [
          { file: 'seed-meridian-1.png', alt: 'Meridian confidential M&A deal room dashboard', caption: 'Private stakeholder workspace under strict per-deal token control.' },
          { file: 'seed-meridian-2.png', alt: 'Meridian real-time stakeholder access audit table', caption: 'Live view telemetry and instant permission revocation controls.' }
        ]
      },
      {
        title: 'Kestrel Autonomous Dispatch',
        slug: 'kestrel-autonomous-dispatch',
        client_name: 'Kestrel Cloud Ops',
        industry: 'Site Reliability Engineering',
        year: 2026,
        category_slug: 'ai-automation',
        is_featured: false,
        display_order: 7,
        status: 'DRAFT',
        visibility: 'PUBLIC',
        summary: 'Human-in-the-loop incident correlation console pairing deterministic infrastructure probes with approval-gated remediation pull requests.',
        challenge: 'On-call engineers spent forty minutes correlating upstream pool saturation across fragmented trace tools during regional traffic spikes.',
        solution: 'Built a deterministic triage workspace that isolates root-cause telemetry and drafts reviewable runbook pull requests pending human sign-off.',
        deliverables: ['Incident Correlation UI', 'Runbook Approval Flow'],
        tech_stack: ['TypeScript', 'Workflow Engine', 'OpenTelemetry'],
        metrics: [
          { label: 'Publish Status', value: 'Draft Preview' }
        ],
        live_url: null,
        tags: ['AI Ops', 'Observability'],
        files: [
          { file: 'seed-kestrel-1.png', alt: 'Kestrel autonomous incident triage trace console', caption: 'Draft case-study preview for SRE incident triage.' }
        ]
      }
    ];

    const insertProject = db.prepare(
      `INSERT INTO projects (
        id, title, slug, client_name, industry, year, summary, challenge, solution,
        deliverables_json, tech_stack_json, metrics_json, live_url, repo_url,
        cover_image_id, category_id, tags_json, is_featured, display_order,
        status, visibility, published_at, seo_title, seo_description, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertProjMedia = db.prepare(
      'INSERT INTO project_media (id, project_id, media_id, caption, media_type, aspect_ratio, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    let meridianProjectId = '';

    for (const p of seedProjects) {
      const pid = deterministicUuid('project:' + p.slug);
      if (p.slug === 'meridian-deal-room') meridianProjectId = pid;
      const isRestricted = p.visibility === 'CLIENT_RESTRICTED' || p.status !== 'PUBLISHED';
      const assetIds = p.files.map((f) => registerAsset(f.file, f.alt, isRestricted, adminId));
      const coverId = assetIds[0] || null;
      const catId = catBySlug.get(p.category_slug)!;
      const pubAt = p.status === 'PUBLISHED' ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null;

      insertProject.run(
        pid,
        p.title,
        p.slug,
        p.client_name,
        p.industry,
        p.year,
        p.summary,
        p.challenge,
        p.solution,
        JSON.stringify(p.deliverables),
        JSON.stringify(p.tech_stack),
        JSON.stringify(p.metrics),
        p.live_url,
        coverId,
        catId,
        JSON.stringify(p.tags),
        p.is_featured ? 1 : 0,
        p.display_order,
        p.status,
        p.visibility,
        pubAt,
        `${p.title} — SOLVARK Case Study`,
        p.summary.slice(0, 155),
        adminId
      );

      p.files.forEach((f, idx) => {
        insertProjMedia.run(
          deterministicUuid('pm:' + p.slug + ':' + idx),
          pid,
          assetIds[idx],
          f.caption,
          'IMAGE',
          '4/5',
          idx
        );
      });
    }

    // Grant sample client account & sample scoped preview link access to Meridian Deal Room
    if (meridianProjectId) {
      db.prepare(
        `INSERT INTO client_project_permissions (id, project_id, user_id, access_label, can_download, granted_by)
         VALUES (?, ?, ?, 'Meridian Capital Stakeholder Account', 1, ?)`
      ).run(deterministicUuid('perm:meridian:client'), meridianProjectId, clientId, adminId);

      db.prepare(
        `INSERT INTO client_project_permissions (id, project_id, user_id, access_label, token_hash, passcode_hash, can_download, granted_by)
         VALUES (?, ?, NULL, 'Meridian NDA Demo Invite (Passcode: 2026)', ?, ?, 0, ?)`
      ).run(
        deterministicUuid('perm:meridian:invite'),
        meridianProjectId,
        sha256('meridian-preview-2026'),
        hashPassword('2026'),
        adminId
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
