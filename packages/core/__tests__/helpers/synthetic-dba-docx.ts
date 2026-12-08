import { deflateRawSync } from 'node:zlib';

function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i]!;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildSyntheticDocxZip(entries: ReadonlyArray<{ name: string; content: string }>): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = Buffer.from(entry.content, 'utf8');
    const comp = deflateRawSync(raw);
    const crc = crc32(raw);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, comp);
    centralParts.push(central);
    offset += local.length + comp.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return new Uint8Array(Buffer.concat([...localParts, centralDir, eocd]));
}

function xmlEsc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const wP = (text: string): string => `<w:p><w:r><w:t>${xmlEsc(text)}</w:t></w:r></w:p>`;
const wBullet = (text: string): string => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>${xmlEsc(text)}</w:t></w:r></w:p>`;

const SYNTHETIC_ROLES: ReadonlyArray<{ period: string; header: string; bullets: readonly string[] }> = [
  {
    period: '2022-04 — Current',
    header: 'Lead Database Administrator | Helios Financial | Singapore',
    bullets: [
      'Architected high-availability MSSQL AlwaysOn Availability Groups and Oracle Data Guard across 180 production nodes.',
      'Automated Azure SQL DB failover evaluation activities and disaster recovery drills across 4 regional clusters.',
      'Migrated legacy Sybase ASE trading ledgers to PostgreSQL 15 with zero unplanned downtime.',
      'Authored PowerShell and Terraform runbooks reducing patch compliance windows by 64%.',
      'Standardized NetBackup snapshot schedules and point-in-time recovery SLAs under 15 minutes.',
      'Tuned multi-terabyte OLTP stored procedures cutting p99 query latency by 48%.',
      'Led database security hardening, TDE key rotation, and MAS TRM audit remediation.',
      'Mentored 6 regional DBAs on incident response and capacity forecasting.',
    ],
  },
  {
    period: '2019-06 — 2022-03',
    header: 'Senior Database Engineer | Northstar Systems | Singapore',
    bullets: [
      'Administered 240+ MSSQL, Oracle 19c, and PostgreSQL instances supporting enterprise settlement workloads.',
      'Executed cross-datacenter storage migrations using NetBackup and SAN replication.',
      'Built PowerShell health-check telemetry collecting deadlock, wait-stat, and IOPS baselines.',
      'Implemented automated SQL Server AlwaysOn failover clustering across primary and DR sites.',
      'Reduced backup window duration by 52% through striped compression and incremental policies.',
      'Partnered with application architects on index partitioning and schema normalization.',
      'Delivered 99.99% uptime across Tier-1 banking payment databases.',
    ],
  },
  {
    period: '2017-01 — 2019-05',
    header: 'Database Administrator | Meridian Data | Singapore',
    bullets: [
      'Managed production Sybase ASE and Oracle RAC clusters for regional treasury systems.',
      'Designed automated PowerShell deployment pipelines for schema rollouts and rollback validation.',
      'Performed quarterly disaster recovery switchover exercises meeting 30-minute RTO targets.',
      'Diagnosed blocking chains, tempdb contention, and execution plan regressions.',
      'Coordinated NetBackup tape-to-cloud archival lifecycle migrations across 120 databases.',
      'Maintained patching cadence and quarterly vulnerability remediation across Windows and Linux hosts.',
      'Documented standard operating procedures for L2 database operations teams.',
    ],
  },
  {
    period: '2014-08 — 2016-12',
    header: 'Infrastructure Database Specialist | Vertex Labs | Bengaluru',
    bullets: [
      'Supported 110+ MSSQL and Oracle production environments with 24x7 on-call rotation.',
      'Upgraded legacy SQL Server 2008 R2 estates to SQL Server 2014 with zero data loss.',
      'Automated routine index rebuilds, statistics updates, and integrity checks via PowerShell.',
      'Configured transactional replication and log shipping topologies for reporting replicas.',
      'Resolved storage throughput bottlenecks in collaboration with VMware and SAN teams.',
      'Established alerting thresholds for tablespace growth, log saturation, and backup failures.',
      'Trained junior administrators on query plan analysis and lock contention triage.',
    ],
  },
  {
    period: '2012-05 — 2014-07',
    header: 'Systems & Database Engineer | Summit Cloud | Hyderabad',
    bullets: [
      'Administered PostgreSQL and MSSQL clusters hosting multi-tenant SaaS workloads.',
      'Implemented nightly NetBackup policies and automated restore verification tests.',
      'Scripted log-rotation and schema drift audit checks in PowerShell and Bash.',
      'Optimized slow reporting queries reducing CPU utilization by 35% during peak hours.',
      'Built staging refresh automation with deterministic PII masking scripts.',
      'Assisted cloud migration readiness assessments for enterprise database estates.',
      'Tracked SLA compliance and change-management approvals across weekly release windows.',
      'Collaborated with QA teams to benchmark load-test database concurrency.',
    ],
  },
  {
    period: '2011-06 — 2012-04',
    header: 'Associate Database Administrator | Orion Infra | Hyderabad',
    bullets: [
      'Monitored Oracle and MSSQL database availability, tablespace capacity, and job schedules.',
      'Executed verified database backups, restores, and user privilege audits.',
      'Supported minor version patching and security baseline compliance checks.',
      'Created incident post-mortem summaries and runbook updates for recurring alerts.',
      'Assisted senior DBAs with log shipping setup and query tuning reviews.',
      'Maintained asset inventory and licensing records for 80+ database instances.',
      'Handled L1/L2 service tickets within strict response SLA targets.',
    ],
  },
];

/** Builds a synthetic 2-column DBA DOCX archive in memory with zero real PII. */
export function buildSyntheticDbaDocxBytes(): Uint8Array {
  const roleRows = SYNTHETIC_ROLES.map((r) => `
    <w:tr>
      <w:tc>${wP(r.period)}</w:tc>
      <w:tc>
        ${wP(r.header)}
        ${r.bullets.map(wBullet).join('\n')}
      </w:tc>
    </w:tr>`).join('\n');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:tbl>
      <w:tr>
        <w:tc>
          ${wP('Arjun Mehta')}
          ${wP('Senior Infrastructure Engineer & Lead Database Administrator')}
          ${wP('Contact')}
          ${wP('Location: Singapore')}
          ${wP('+65-90001122')}
          <w:p><w:hyperlink r:id="rId1"><w:r><w:t>arjun.mehta@example.com</w:t></w:r></w:hyperlink></w:p>
          <w:p><w:hyperlink r:id="rId2"><w:r><w:t>LinkedIn</w:t></w:r></w:hyperlink></w:p>
          ${wP('Work Authorization: Employment Pass')}
          ${wP('Skills')}
          ${wP('Databases: MSSQL, Oracle, Sybase ASE, PostgreSQL')}
          ${wP('Automation: PowerShell, Python, Terraform')}
          ${wP('Backup & DR: NetBackup, Commvault, AlwaysOn AG')}
          ${wP('Cloud Platforms: Azure SQL DB, AWS RDS, Linux')}
          ${wP('Certifications')}
          ${wP('Microsoft Certified: Azure Database Administrator | Microsoft | 2023')}
          ${wP('Oracle Database SQL Certified Associate | Oracle | 2021')}
          ${wP('AWS Certified Database Specialty | Amazon Web Services | 2022')}
          ${wP('ITIL Foundation in IT Service Management | AXELOS | 2019')}
          ${wP('Languages')}
          ${wP('English - Native')}
          ${wP('Hindi - Native')}
          ${wP('Tamil - Fluent')}
          ${wP('Mandarin - Conversational')}
          ${wP('Malay - Basic')}
        </w:tc>
        <w:tc>
          ${wP('Summary')}
          ${wP('Enterprise database and cloud infrastructure architect with 12+ years managing mission-critical MSSQL, Oracle, Sybase ASE, and PostgreSQL estates across Tier-1 financial institutions.')}
          ${wP('Work History')}
          <w:tbl>
            ${roleRows}
          </w:tbl>
          ${wP('Education')}
          ${wP('Bachelor of Engineering in Computer Science | National Institute of Technology | 2007 - 2011')}
        </w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="mailto:arjun.mehta@example.com" TargetMode="External"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://linkedin.com/in/arjun-mehta-dba" TargetMode="External"/>
</Relationships>`;

  return buildSyntheticDocxZip([
    { name: 'word/document.xml', content: documentXml },
    { name: 'word/_rels/document.xml.rels', content: relsXml },
  ]);
}
