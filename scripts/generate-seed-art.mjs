import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const CHROME_EXE =
  'C:\\Users\\MR LV\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1248\\chrome-headless-shell-win64\\chrome-headless-shell.exe';

const PLATES = [
  // 1. FinLedger Treasury OS
  {
    file: 'seed-finledger-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#081221',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'FINLEDGER · TREASURY CONSOLE',
      title: 'Multi-Currency Cash Position',
      subtitle: 'Real-time sweep routing across INR, SGD, and USD settlement rails.',
      body: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:28px;">
          <div style="background:#0F1E33;border:1px solid rgba(16,110,190,0.4);border-radius:16px;padding:24px;">
            <div style="font-size:13px;color:#8EA5C4;">SETTLEMENT RAIL A · SGD</div>
            <div style="font-size:38px;font-weight:700;color:#F8FAFC;margin-top:10px;font-variant-numeric:tabular-nums;">S$ 4,820,400</div>
            <div style="margin-top:14px;height:6px;border-radius:99px;background:#182D49;"><div style="width:76%;height:100%;border-radius:99px;background:#0FFCBE;"></div></div>
          </div>
          <div style="background:#0F1E33;border:1px solid rgba(148,163,184,0.18);border-radius:16px;padding:24px;">
            <div style="font-size:13px;color:#8EA5C4;">SETTLEMENT RAIL B · INR</div>
            <div style="font-size:38px;font-weight:700;color:#F8FAFC;margin-top:10px;font-variant-numeric:tabular-nums;">₹ 18.42 Cr</div>
            <div style="margin-top:14px;height:6px;border-radius:99px;background:#182D49;"><div style="width:61%;height:100%;border-radius:99px;background:#106EBE;"></div></div>
          </div>
        </div>
        <div style="background:#0C1829;border:1px solid rgba(148,163,184,0.16);border-radius:18px;padding:26px;margin-top:22px;">
          <div style="display:flex;justify-content:space-between;color:#94A3B8;font-size:13px;padding-bottom:14px;border-bottom:1px solid rgba(148,163,184,0.14);">
            <span>LEDGER BATCH</span><span>COUNTERPARTY</span><span>STATUS</span>
          </div>
          ${[
            ['TX-9048', 'DBS Singapore Nostro', 'RECONCILED'],
            ['TX-9049', 'HDFC Corporate Escrow', 'RECONCILED'],
            ['TX-9050', 'Stripe Treasury APAC', 'QUEUED'],
            ['TX-9051', 'ICICI Cross-Border FX', 'RECONCILED']
          ].map(([id, name, st]) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:18px 0;border-bottom:1px solid rgba(148,163,184,0.08);font-size:16px;color:#E2E8F0;">
              <span style="font-family:monospace;color:#7DD3FC;">${id}</span>
              <span>${name}</span>
              <span style="padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;background:${st==='RECONCILED'?'rgba(15,252,190,0.14)':'rgba(16,110,190,0.22)'};color:${st==='RECONCILED'?'#0FFCBE':'#93C5FD'};">${st}</span>
            </div>
          `).join('')}
        </div>
      `
    })
  },
  {
    file: 'seed-finledger-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0C1628',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'FINLEDGER · FX RULE ENGINE',
      title: 'Automated Treasury Rules',
      subtitle: 'Policy-driven threshold triggers with cryptographic dual sign-off.',
      body: `
        <div style="background:#111E34;border:1px solid rgba(148,163,184,0.18);border-radius:18px;padding:30px;margin-top:26px;">
          <div style="font-size:14px;color:#0FFCBE;font-family:monospace;">POLICY :: APAC-SWEEP-04</div>
          <div style="font-size:24px;font-weight:600;color:#F8FAFC;margin-top:10px;">When Operating Float > S$ 2.5M</div>
          <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;margin-top:28px;">
            <div style="background:#0A1322;border:1px solid rgba(148,163,184,0.2);border-radius:14px;padding:20px;">
              <div style="font-size:12px;color:#94A3B8;">SOURCE VAULT</div>
              <div style="font-size:20px;color:#F8FAFC;margin-top:6px;">SG Operating Pool</div>
            </div>
            <div style="width:44px;height:44px;border-radius:50%;background:#106EBE;color:#fff;display:grid;place-items:center;font-weight:700;">→</div>
            <div style="background:#0A1322;border:1px solid rgba(15,252,190,0.35);border-radius:14px;padding:20px;">
              <div style="font-size:12px;color:#0FFCBE;">TARGET ALLOCATION</div>
              <div style="font-size:20px;color:#F8FAFC;margin-top:6px;">Overnight Yield Reserve</div>
            </div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px;">
          <div style="background:#111E34;border-radius:16px;padding:24px;border:1px solid rgba(148,163,184,0.16);">
            <div style="font-size:13px;color:#94A3B8;">SIGNATURES REQUIRED</div>
            <div style="font-size:34px;font-weight:700;color:#F8FAFC;margin-top:12px;">2 of 3 Approvers</div>
          </div>
          <div style="background:#111E34;border-radius:16px;padding:24px;border:1px solid rgba(148,163,184,0.16);">
            <div style="font-size:13px;color:#94A3B8;">SETTLEMENT SLA</div>
            <div style="font-size:34px;font-weight:700;color:#0FFCBE;margin-top:12px;">< 180 Seconds</div>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-finledger-3.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#091322',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'FINLEDGER · AUDIT & COMPLIANCE',
      title: 'Immutable Ledger Trail',
      subtitle: 'Line-by-line ISO 20022 payload inspection for CFO sign-off.',
      body: `
        <div style="background:#0E1B2F;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:28px;margin-top:26px;font-family:monospace;font-size:15px;line-height:1.75;color:#CBD5E1;">
          <div style="color:#0FFCBE;">// ISO20022.camt.053.001.08 verified</div>
          <div><span style="color:#64748B;">01</span>  statement_id: "STMT-2026-Q4-8821"</div>
          <div><span style="color:#64748B;">02</span>  clearing_rail: "FAST-SG / NEFT-IN"</div>
          <div><span style="color:#64748B;">03</span>  variance_bps: 0.00</div>
          <div><span style="color:#64748B;">04</span>  merkle_proof: "8f4b2c...91d0e"</div>
          <div><span style="color:#64748B;">05</span>  custody_signoff: "VERIFIED"</div>
        </div>
        <div style="margin-top:24px;background:#106EBE;border-radius:16px;padding:26px;color:#F8FAFC;">
          <div style="font-size:13px;opacity:0.85;">MONTH-END CLOSE WORKFLOW</div>
          <div style="font-size:28px;font-weight:700;margin-top:8px;">Zero manual CSV merges across 14 subsidiary ledgers.</div>
        </div>
      `
    })
  },

  // 2. Kinetix Fleet Telemetry
  {
    file: 'seed-kinetix-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0B111C',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'KINETIX · COLD-CHAIN TELEMETRY',
      title: 'Live Corridor Dispatch',
      subtitle: 'Sub-second thermal & GPS monitoring across 1,400 refrigerated units.',
      body: `
        <div style="background:#131C2E;border:1px solid rgba(15,252,190,0.28);border-radius:18px;padding:26px;margin-top:24px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="color:#F8FAFC;font-size:20px;font-weight:600;">NH-48 Mumbai -> Pune Express</span>
            <span style="padding:6px 14px;border-radius:999px;background:rgba(15,252,190,0.14);color:#0FFCBE;font-size:13px;font-weight:600;">NOMINAL · 2.4°C</span>
          </div>
          <svg viewBox="0 0 800 220" style="width:100%;height:220px;margin-top:20px;">
            <path d="M 30 170 C 190 155, 260 65, 420 95 C 570 120, 640 45, 770 55" fill="none" stroke="#106EBE" stroke-width="5"/>
            <path d="M 30 170 C 190 155, 260 65, 420 95" fill="none" stroke="#0FFCBE" stroke-width="5"/>
            <circle cx="30" cy="170" r="9" fill="#0FFCBE"/>
            <circle cx="420" cy="95" r="11" fill="#0FFCBE" stroke="#0B111C" stroke-width="4"/>
            <circle cx="770" cy="55" r="9" fill="#64748B"/>
          </svg>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:20px;">
          ${[['CARGO TEMP','2.4 °C'],['HUMIDITY','44 %'],['ETA WINDOW','14m ahead']].map(([k,v]) => `
            <div style="background:#131C2E;border:1px solid rgba(148,163,184,0.16);border-radius:14px;padding:20px;">
              <div style="font-size:12px;color:#94A3B8;">${k}</div>
              <div style="font-size:28px;font-weight:700;color:#F8FAFC;margin-top:8px;">${v}</div>
            </div>
          `).join('')}
        </div>
      `
    })
  },
  {
    file: 'seed-kinetix-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0E1524',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'KINETIX · MOBILE DRIVER COMPANION',
      title: 'Offline-First Proof of Delivery',
      subtitle: 'High-contrast cab UI built for low-connectivity highway depots.',
      body: `
        <div style="max-width:480px;margin:26px auto 0;background:#162033;border:1px solid rgba(148,163,184,0.24);border-radius:28px;padding:28px;">
          <div style="font-size:13px;color:#0FFCBE;">WAYBILL #KX-4491</div>
          <div style="font-size:26px;font-weight:700;color:#F8FAFC;margin-top:8px;">Bay 12 · Biologics Depot</div>
          <div style="margin-top:22px;display:flex;flex-direction:column;gap:12px;">
            <div style="background:#0E1524;padding:16px;border-radius:12px;color:#E2E8F0;">1. Seal barcode verified (OK)</div>
            <div style="background:#0E1524;padding:16px;border-radius:12px;color:#E2E8F0;">2. Thermal log uploaded (+2.1°C)</div>
            <div style="background:#106EBE;padding:16px;border-radius:12px;color:#fff;font-weight:600;text-align:center;">Confirm Handover & Sync</div>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-kinetix-3.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0A101B',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'KINETIX · EXCEPTION TRIAGE',
      title: 'Predictive Door-Seal Alerts',
      subtitle: 'Automated escalation matrix preventing cold-chain spoilage.',
      body: `
        <div style="display:flex;flex-direction:column;gap:16px;margin-top:28px;">
          ${[
            ['ALERT · UNIT 318', 'Compressor draw spike +18% outside baseline', 'DISPATCHED'],
            ['ALERT · UNIT 704', 'Loading bay dwell > 14 mins at Hub Bhiwandi', 'ACKNOWLEDGED'],
            ['RESOLVED · UNIT 112', 'Sensor calibration drift cleared remotely', 'CLOSED']
          ].map(([head, desc, st]) => `
            <div style="background:#121B2D;border:1px solid rgba(148,163,184,0.18);border-radius:16px;padding:24px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:13px;color:#0FFCBE;font-family:monospace;">${head}</div>
                <div style="font-size:19px;color:#F8FAFC;margin-top:6px;">${desc}</div>
              </div>
              <span style="padding:8px 14px;border-radius:999px;background:#1B2840;color:#CBD5E1;font-size:12px;font-weight:600;">${st}</span>
            </div>
          `).join('')}
        </div>
      `
    })
  },

  // 3. Vela Commerce Architecture
  {
    file: 'seed-vela-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0B131E',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'VELA · HEADLESS COMMERCE',
      title: 'Composable Hardware Storefront',
      subtitle: 'Sub-200ms edge storefront with live regional warehouse inventory.',
      body: `
        <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:20px;margin-top:28px;">
          <div style="background:#121D2E;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:28px;">
            <div style="font-size:13px;color:#0FFCBE;">EDITION 04 · ACOUSTIC</div>
            <div style="font-size:34px;font-weight:700;color:#F8FAFC;margin-top:10px;">Vela Studio Monitor M2</div>
            <p style="font-size:16px;color:#94A3B8;margin-top:12px;line-height:1.6;">Machined anodized chassis. Ships same-day from Bengaluru and Rotterdam fulfillment centers.</p>
            <div style="margin-top:26px;display:inline-block;background:#0FFCBE;color:#08121E;font-weight:700;padding:12px 24px;border-radius:999px;">Configure Build</div>
          </div>
          <div style="background:#16243A;border-radius:18px;padding:26px;display:flex;flex-direction:column;justify-content:space-between;">
            <div style="font-size:13px;color:#94A3B8;">IN STOCK AT HUB</div>
            <div style="font-size:44px;font-weight:700;color:#F8FAFC;">142</div>
            <div style="font-size:14px;color:#0FFCBE;">Next courier dispatch 16:30 IST</div>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-vela-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0D1523',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'VELA · CHECKOUT & FULFILLMENT',
      title: 'Multi-Region Tax & Duty Engine',
      subtitle: 'Unified UPI, SEPA, and card settlement with zero page-reload transitions.',
      body: `
        <div style="background:#142034;border:1px solid rgba(148,163,184,0.18);border-radius:18px;padding:28px;margin-top:28px;">
          ${[
            ['Bengaluru Direct', 'GST 18% · Free 24h Courier', '₹ 38,900'],
            ['Singapore Hub', 'GST 9% · Same-Day Courier', 'S$ 640'],
            ['EU Rotterdam', 'VAT 21% · DHL Express', '€ 430']
          ].map(([hub, meta, price]) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:20px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
              <div>
                <div style="font-size:20px;font-weight:600;color:#F8FAFC;">${hub}</div>
                <div style="font-size:14px;color:#94A3B8;margin-top:4px;">${meta}</div>
              </div>
              <div style="font-size:22px;font-weight:700;color:#0FFCBE;">${price}</div>
            </div>
          `).join('')}
        </div>
      `
    })
  },
  {
    file: 'seed-vela-3.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0A111D',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'VELA · CORE WEB VITALS',
      title: 'Edge Cache Architecture',
      subtitle: 'Stale-while-revalidate catalog graph with instant webhook invalidation.',
      body: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:28px;">
          ${[['LCP (P75)','0.78 s'],['CLS','0.00'],['INP','34 ms'],['EDGE HIT RATIO','98.4 %']].map(([l,v]) => `
            <div style="background:#121D30;border:1px solid rgba(16,110,190,0.35);border-radius:16px;padding:28px;">
              <div style="font-size:13px;color:#94A3B8;">${l}</div>
              <div style="font-size:44px;font-weight:700;color:#F8FAFC;margin-top:10px;">${v}</div>
            </div>
          `).join('')}
        </div>
      `
    })
  },

  // 4. Aether Clinical Portal
  {
    file: 'seed-aether-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#08121D',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'AETHER · DIAGNOSTIC WORKFLOW',
      title: 'Clinician Handoff Board',
      subtitle: 'Structured triage and lab-order synchronization across 12 specialties.',
      body: `
        <div style="background:#0F1D2E;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:28px;margin-top:26px;">
          ${[
            ['Cardiology Wing', '14 active intake charts · 2 stat panels', 'ON SCHEDULE'],
            ['Radiology Queue', 'MRI Spine review ready for sign-off', 'PRIORITY'],
            ['Pathology Sync', 'HL7 FHIR stream active · 0 dropped msgs', 'HEALTHY']
          ].map(([w, s, st]) => `
            <div style="padding:20px;background:#0A1421;border-radius:14px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:20px;font-weight:600;color:#F8FAFC;">${w}</div>
                <div style="font-size:14px;color:#94A3B8;margin-top:4px;">${s}</div>
              </div>
              <span style="padding:6px 14px;border-radius:999px;background:rgba(15,252,190,0.14);color:#0FFCBE;font-size:12px;font-weight:600;">${st}</span>
            </div>
          `).join('')}
        </div>
      `
    })
  },
  {
    file: 'seed-aether-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0B1522',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'AETHER · PATIENT ACCESS',
      title: 'Zero-Friction Intake Flow',
      subtitle: 'Accessible WCAG AA multi-step booking in English, Hindi, and Kannada.',
      body: `
        <div style="background:#132136;border-radius:18px;padding:30px;margin-top:26px;">
          <div style="font-size:13px;color:#0FFCBE;">STEP 02 · DIAGNOSTIC SLOT</div>
          <div style="font-size:26px;font-weight:700;color:#F8FAFC;margin-top:8px;">Select Consultation Window</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:24px;">
            ${['09:30 AM','10:15 AM','11:00 AM','02:00 PM','03:30 PM','04:45 PM'].map((t, i) => `
              <div style="padding:18px;border-radius:12px;text-align:center;font-weight:600;background:${i===1?'#106EBE':'#0A1320'};border:1px solid ${i===1?'#0FFCBE':'rgba(148,163,184,0.2)'};color:#F8FAFC;">${t}</div>
            `).join('')}
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-aether-3.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0A111D',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'AETHER · PRIVACY ARCHITECTURE',
      title: 'Consent & Record Vault',
      subtitle: 'Granular patient data consent logs compliant with DISHA & ABDM.',
      body: `
        <div style="background:#121E32;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:28px;margin-top:28px;">
          <div style="font-size:18px;color:#F8FAFC;font-weight:600;">Active Consent Scopes</div>
          <div style="margin-top:18px;display:flex;flex-direction:column;gap:12px;">
            <div style="padding:16px;background:#0B1320;border-radius:12px;color:#CBD5E1;display:flex;justify-content:space-between;"><span>Lab Diagnostics Read</span><span style="color:#0FFCBE;">GRANTED · 30D</span></div>
            <div style="padding:16px;background:#0B1320;border-radius:12px;color:#CBD5E1;display:flex;justify-content:space-between;"><span>Pharmacy Prescription</span><span style="color:#0FFCBE;">GRANTED · ONE-TIME</span></div>
            <div style="padding:16px;background:#0B1320;border-radius:12px;color:#94A3B8;display:flex;justify-content:space-between;"><span>External Research Share</span><span>REVOKED</span></div>
          </div>
        </div>
      `
    })
  },

  // 5. Norden Spatial Identity
  {
    file: 'seed-norden-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0D1119',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'NORDEN · ARCHITECTURAL MONOGRAPH',
      title: 'Cross-Laminated Timber Grid',
      subtitle: 'Editorial digital archive for civic timber structures across Oslo and Bengaluru.',
      body: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:28px;">
          <div style="background:#161E2D;border:1px solid rgba(148,163,184,0.2);border-radius:16px;padding:28px;min-height:280px;display:flex;flex-direction:column;justify-content:space-between;">
            <span style="font-size:64px;font-weight:700;color:#F8FAFC;line-height:1;">Aa</span>
            <div>
              <div style="font-size:18px;font-weight:600;color:#0FFCBE;">Typographic Proportion</div>
              <div style="font-size:14px;color:#94A3B8;margin-top:6px;">Modular 12-column Swiss baseline grid.</div>
            </div>
          </div>
          <div style="background:#106EBE;border-radius:16px;padding:28px;min-height:280px;display:flex;flex-direction:column;justify-content:space-between;">
            <span style="font-size:14px;color:#E2E8F0;">CO2 SEQUESTERED</span>
            <div>
              <div style="font-size:48px;font-weight:700;color:#F8FAFC;">1,840 t</div>
              <div style="font-size:14px;color:#E2E8F0;margin-top:6px;">Verified structural timber archive</div>
            </div>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-norden-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0B1018',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'NORDEN · WAYFINDING SYSTEM',
      title: 'Tactile Campus Signage',
      subtitle: 'High-contrast engraved aluminum and dark slate directional modules.',
      body: `
        <div style="background:#141C2B;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:34px;margin-top:28px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:16px;">
            <span style="font-size:32px;font-weight:700;color:#F8FAFC;">Atrium Hall 03</span>
            <span style="font-size:24px;color:#0FFCBE;">Level +2 ↗</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid rgba(148,163,184,0.2);padding:20px 0;">
            <span style="font-size:32px;font-weight:700;color:#F8FAFC;">Timber Fabrication Lab</span>
            <span style="font-size:24px;color:#94A3B8;">Ground →</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;padding-top:20px;">
            <span style="font-size:32px;font-weight:700;color:#F8FAFC;">Acoustic Courtyard</span>
            <span style="font-size:24px;color:#94A3B8;">West ↓</span>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-norden-3.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0B111C',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'NORDEN · DIGITAL ARCHIVE',
      title: 'Interactive Blueprint Index',
      subtitle: 'Filterable project ledger spanning civic halls, studios, and bridges.',
      body: `
        <div style="background:#131C2D;border-radius:18px;padding:28px;margin-top:28px;">
          ${[
            ['2025', 'Viken Maritime Pavilion', 'Oslo · 4,200 sqm'],
            ['2025', 'Indiranagar Craft Forum', 'Bengaluru · 2,900 sqm'],
            ['2024', 'Bergen Timber Bridge', 'Bergen · 110m Span']
          ].map(([yr, nm, meta]) => `
            <div style="display:grid;grid-template-columns:80px 1fr auto;gap:16px;padding:18px 0;border-bottom:1px solid rgba(148,163,184,0.14);align-items:center;">
              <span style="color:#0FFCBE;font-family:monospace;">${yr}</span>
              <span style="color:#F8FAFC;font-size:20px;font-weight:600;">${nm}</span>
              <span style="color:#94A3B8;font-size:14px;">${meta}</span>
            </div>
          `).join('')}
        </div>
      `
    })
  },

  // 6. Meridian Deal Room (CLIENT_RESTRICTED)
  {
    file: 'seed-meridian-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#070D17',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'MERIDIAN · CONFIDENTIAL NDA',
      title: 'Zero-Trust M&A Data Room',
      subtitle: 'Scoped stakeholder vaults with dynamic watermarking and session revocation.',
      body: `
        <div style="background:#101929;border:1px solid rgba(15,252,190,0.3);border-radius:18px;padding:28px;margin-top:26px;">
          <div style="font-size:13px;color:#0FFCBE;">ACCESS POLICY :: STRICT PER-DEAL TOKEN</div>
          <div style="font-size:26px;font-weight:700;color:#F8FAFC;margin-top:10px;">Deal Room #MR-2026-88</div>
          <div style="margin-top:20px;display:flex;flex-direction:column;gap:12px;">
            <div style="padding:16px;background:#09111E;border-radius:12px;color:#E2E8F0;display:flex;justify-content:space-between;"><span>Series C Financial Model</span><span style="color:#0FFCBE;">WATERMARKED</span></div>
            <div style="padding:16px;background:#09111E;border-radius:12px;color:#E2E8F0;display:flex;justify-content:space-between;"><span>IP Assignment Ledger</span><span style="color:#0FFCBE;">VIEW ONLY</span></div>
          </div>
        </div>
      `
    })
  },
  {
    file: 'seed-meridian-2.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#08101C',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'MERIDIAN · ACCESS AUDIT',
      title: 'Real-Time Stakeholder Telemetry',
      subtitle: 'Instant visibility into document inspection and one-click token revocation.',
      body: `
        <div style="background:#111B2E;border:1px solid rgba(148,163,184,0.2);border-radius:18px;padding:28px;margin-top:26px;">
          ${[
            ['Partner Legal Team', 'Token #9a4f', 'ACTIVE · 14 VIEWS'],
            ['Lead Institutional LP', 'Account Auth', 'ACTIVE · 6 VIEWS'],
            ['External Advisor B', 'Token #3d12', 'REVOKED']
          ].map(([u, m, s]) => `
            <div style="display:flex;justify-content:space-between;padding:18px 0;border-bottom:1px solid rgba(148,163,184,0.12);color:#F8FAFC;">
              <div><div style="font-weight:600;font-size:18px;">${u}</div><div style="font-size:13px;color:#94A3B8;">${m}</div></div>
              <span style="color:${s==='REVOKED'?'#F87171':'#0FFCBE'};font-size:13px;font-weight:600;">${s}</span>
            </div>
          `).join('')}
        </div>
      `
    })
  },

  // 7. Kestrel Autonomous Dispatch (DRAFT)
  {
    file: 'seed-kestrel-1.png',
    w: 1200,
    h: 1500,
    html: renderPlate({
      bg: '#0A101B',
      accent: '#0FFCBE',
      blue: '#106EBE',
      tag: 'KESTREL · AI ORCHESTRATION',
      title: 'Autonomous Incident Triage',
      subtitle: 'Human-in-the-loop runbook execution for SRE operations.',
      body: `
        <div style="background:#121B2D;border:1px solid rgba(16,110,190,0.4);border-radius:18px;padding:28px;margin-top:26px;font-family:monospace;color:#E2E8F0;font-size:15px;line-height:1.7;">
          <div style="color:#0FFCBE;">[agent-run] trace_id=ks_99182</div>
          <div>1. Detected p99 latency spike on ap-south-1 edge</div>
          <div>2. Correlated upstream pool saturation (conn=98%)</div>
          <div>3. Proposed scale-out PR #412 -> awaiting approval</div>
        </div>
      `
    })
  }
];

function renderPlate({ bg, accent, blue, tag, title, subtitle, body }) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 1500px;
    background: ${bg};
    color: #F1F5F9;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    padding: 84px 72px;
    display: flex; flex-direction: column; justify-content: space-between;
    position: relative; overflow: hidden;
  }
  .grid-bg {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px);
    background-size: 64px 64px;
    pointer-events: none;
  }
  .top-bar { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: center; }
  .tag { font-size: 15px; font-weight: 700; letter-spacing: 0.14em; color: ${accent}; }
  .mark { font-size: 16px; font-weight: 700; letter-spacing: 0.16em; color: #94A3B8; }
  .main { position: relative; z-index: 2; margin-top: 64px; flex: 1; }
  h1 { font-size: 68px; line-height: 1.04; letter-spacing: -0.025em; color: #F8FAFC; font-weight: 700; }
  .sub { font-size: 24px; line-height: 1.45; color: #94A3B8; margin-top: 22px; max-width: 820px; }
  .foot { position: relative; z-index: 2; border-top: 1px solid rgba(148,163,184,0.18); padding-top: 24px; display: flex; justify-content: space-between; font-size: 15px; color: #64748B; }
</style>
</head>
<body>
  <div class="grid-bg"></div>
  <div class="top-bar">
    <span class="tag">${tag}</span>
    <span class="mark">SOLVARK ENGINEERING</span>
  </div>
  <div class="main">
    <h1>${title}</h1>
    <p class="sub">${subtitle}</p>
    <div style="margin-top:44px;">${body}</div>
  </div>
  <div class="foot">
    <span>SOLVARK CASE ARTIFACT</span>
    <span style="color:${blue};font-weight:600;">PRODUCTION SYSTEM SPEC</span>
  </div>
</body>
</html>`;
}

async function main() {
  const profileDir = path.resolve(process.cwd(), 'data', '.art-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  const port = 9298;
  const proc = spawn(
    CHROME_EXE,
    [
      `--remote-debugging-port=${port}`,
      '--remote-debugging-address=127.0.0.1',
      '--remote-allow-origins=*',
      `--user-data-dir=${profileDir}`,
      '--window-size=1200,1500',
      '--no-sandbox',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    let targetWs = null;
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await res.json();
        const page = list.find((t) => t.type === 'page');
        if (page?.webSocketDebuggerUrl) {
          targetWs = page.webSocketDebuggerUrl;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!targetWs) throw new Error('Could not connect to Chromium CDP for artwork rendering');

    const ws = new WebSocket(targetWs);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    let id = 1;
    const call = (method, params = {}) =>
      new Promise((res, rej) => {
        const myId = id++;
        const onMsg = (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.id === myId) {
            ws.removeEventListener('message', onMsg);
            if (msg.error) rej(new Error(msg.error.message));
            else res(msg.result);
          }
        };
        ws.addEventListener('message', onMsg);
        ws.send(JSON.stringify({ id: myId, method, params }));
      });

    await call('Page.enable');
    for (const plate of PLATES) {
      await call('Emulation.setDeviceMetricsOverride', {
        width: plate.w,
        height: plate.h,
        deviceScaleFactor: 1,
        mobile: false,
      });
      const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(plate.html);
      await call('Page.navigate', { url: dataUrl });
      await new Promise((r) => setTimeout(r, 150));
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(UPLOADS_DIR, plate.file);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      console.log('Rendered', plate.file, fs.statSync(outPath).size, 'bytes');
    }
    ws.close();
  } finally {
    proc.kill();
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
