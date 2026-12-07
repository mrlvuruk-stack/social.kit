export function CapabilitiesMatrix() {
  const disciplines = [
    {
      title: 'Web Platforms',
      desc: 'Multi-tenant operational consoles, treasury systems, and high-throughput web applications built on strict TypeScript contracts.',
      scope: 'Architecture + Full-Stack',
    },
    {
      title: 'Product Engineering',
      desc: 'Telemetry pipelines, offline-resilient mobile companions, and accessible healthcare or logistics workflows.',
      scope: 'Web + Mobile Systems',
    },
    {
      title: 'Digital Commerce',
      desc: 'Composable storefronts engineered for sub-second interaction latency, regional tax rules, and multi-warehouse fulfillment.',
      scope: 'Edge + Payments',
    },
    {
      title: 'Security and Portals',
      desc: 'Permission-scoped client vaults, zero-trust document rooms, and auditable publishing workflows for confidential engagements.',
      scope: 'RBAC + Private Delivery',
    },
  ];

  return (
    <section id="capabilities" className="section section--surface">
      <div className="container">
        <div className="section__head">
          <h2 className="section__title">
            Engineering disciplines behind every release.
          </h2>
          <p className="section__lead">
            Design systems, server architecture, and security controls built by one integrated studio serving Indian and global product teams.
          </p>
        </div>

        <div className="cap-rows">
          {disciplines.map((item) => (
            <div key={item.title} className="cap-row">
              <h3 className="cap-row__title">{item.title}</h3>
              <p className="cap-row__desc">{item.desc}</p>
              <span className="cap-row__scope">{item.scope}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
