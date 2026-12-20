/**
 * Export Engine - Multi-format output (JSON, CSV, XLSX, SQL)
 * Supports template selection, advanced segmented fields, and segmented filtering
 */
const ExcelJS = require('exceljs');
const storage = require('./storage');

// === TEMPLATE DEFINITIONS ===
const TEMPLATES = {
  full: {
    name: 'Completo',
    description: 'Todos os campos disponíveis, incluindo sistemas, WhatsApp, CNPJ e scores (42 colunas)',
    columns: [
      'id', 'company', 'company_legal_name', 'name', 'niche', 'category',
      'email', 'phone', 'whatsapp', 'whatsapp_url', 'cnpj', 'company_size',
      'website', 'city', 'uf', 'address', 'role', 'source', 'status',
      'rating', 'reviews', 'instagram_url', 'facebook_url', 'linkedin_url',
      'twitter_url', 'youtube_url', 'tiktok_url', 'yelp_url', 'bbb_url',
      'google_rating', 'google_reviews', 'services_offered', 'tech_stack',
      'systems_detected', 'subdomains', 'has_ssl', 'digital_maturity_score',
      'lead_score', 'outreach_priority', 'opportunity_tags', 'opportunities',
      'pain_hypothesis', 'confidence_score', 'notes', 'created_at', 'updated_at'
    ]
  },
  segmented: {
    name: 'Prospecção Segmentada',
    description: 'Focado em nicho, sistemas acoplados, lacunas digitais, WhatsApp, CNPJ e pitch (20 colunas)',
    columns: [
      'company', 'niche', 'category', 'city', 'whatsapp', 'phone', 'email',
      'cnpj', 'website', 'instagram_url', 'rating', 'reviews', 'tech_stack',
      'systems_detected', 'subdomains', 'digital_maturity_score', 'lead_score',
      'outreach_priority', 'opportunity_tags', 'pain_hypothesis'
    ]
  },
  outreach: {
    name: 'Outreach',
    description: 'Campos essenciais para prospecção ativa (15 colunas)',
    columns: [
      'company', 'name', 'email', 'phone', 'whatsapp', 'city', 'website',
      'instagram_url', 'linkedin_url', 'services_offered', 'systems_detected',
      'digital_maturity_score', 'lead_score', 'outreach_priority', 'pain_hypothesis'
    ]
  },
  crm: {
    name: 'CRM Import',
    description: 'Formato compatível com CRM (17 colunas)',
    columns: [
      'company', 'name', 'email', 'phone', 'whatsapp', 'cnpj', 'website',
      'city', 'address', 'role', 'source', 'status', 'rating', 'reviews',
      'services_offered', 'notes', 'created_at'
    ]
  },
  minimal: {
    name: 'Minimal',
    description: 'Apenas dados básicos (7 colunas)',
    columns: ['company', 'name', 'email', 'phone', 'whatsapp', 'city', 'source']
  },
  enrichment: {
    name: 'Enriquecimento',
    description: 'Focado em dados técnicos, sistemas e redes (22 colunas)',
    columns: [
      'company', 'email', 'phone', 'whatsapp', 'cnpj', 'website',
      'instagram_url', 'facebook_url', 'linkedin_url', 'twitter_url',
      'youtube_url', 'yelp_url', 'google_rating', 'google_reviews',
      'services_offered', 'tech_stack', 'systems_detected', 'subdomains',
      'has_ssl', 'digital_maturity_score', 'lead_score', 'enrichment_source'
    ]
  }
};

// === HELPER: Flatten lead + enrichments ===
function flattenLead(lead) {
  const enrichments = storage.getEnrichments(lead.id);
  const enr = enrichments && enrichments.length > 0 ? enrichments[enrichments.length - 1] : {};
  const analysis = enr.analysis || {};

  const techArr = enr.tech_stack?.length ? enr.tech_stack : (lead.tech_stack || []);
  const sysArr = enr.systems_detected?.length ? enr.systems_detected : (lead.systems_detected || []);
  const subArr = enr.subdomains?.length ? enr.subdomains : (lead.subdomains || []);
  const oppTagsArr = enr.opportunity_tags?.length ? enr.opportunity_tags : (lead.opportunity_tags || []);
  const oppTextArr = analysis.opportunities?.length
    ? analysis.opportunities
    : (enr.opportunities?.length ? enr.opportunities : (lead.opportunities || []));

  const hasSslVal = enr.has_ssl !== null && enr.has_ssl !== undefined ? enr.has_ssl : lead.has_ssl;

  return {
    ...lead,
    email: enr.email_found || lead.email || '',
    phone: enr.phone_found || lead.phone || '',
    whatsapp: enr.whatsapp || lead.whatsapp || '',
    whatsapp_url: enr.whatsapp_url || lead.whatsapp_url || '',
    cnpj: enr.cnpj || lead.cnpj || '',
    company_legal_name: lead.company_legal_name || enr.cnpj_details?.razao_social || '',
    company_size: lead.company_size || enr.company_size || enr.cnpj_details?.porte || '',
    niche: enr.niche || lead.niche || '',
    category: lead.category || '',
    website: enr.website || lead.website || '',
    instagram_url: enr.instagram_url || lead.instagram_url || '',
    facebook_url: enr.facebook_url || lead.facebook_url || '',
    linkedin_url: enr.linkedin_url || lead.linkedin_url || '',
    twitter_url: enr.twitter_url || lead.twitter_url || '',
    youtube_url: enr.youtube_url || lead.youtube_url || '',
    tiktok_url: enr.tiktok_url || lead.tiktok_url || '',
    yelp_url: enr.yelp_url || '',
    bbb_url: enr.bbb_url || '',
    google_rating: enr.google_rating ?? lead.rating ?? null,
    google_reviews: enr.google_reviews_count ?? lead.reviews ?? null,
    services_offered: Array.isArray(enr.services_offered) ? enr.services_offered.join(', ') : '',
    tech_stack: Array.isArray(techArr) ? techArr.join(', ') : '',
    systems_detected: Array.isArray(sysArr) ? sysArr.join(', ') : '',
    tracking_audit: enr.tracking_audit || lead.tracking_audit || null,
    email_deliverability: enr.email_deliverability || lead.email_deliverability || '',
    subdomains: Array.isArray(subArr) ? subArr.join(', ') : '',
    years_in_business: enr.years_in_business || null,
    license_number: enr.license_number || '',
    has_ssl: hasSslVal === null || hasSslVal === undefined ? '' : (hasSslVal ? 'Yes' : 'No'),
    digital_maturity_score: analysis.digital_maturity_score ?? enr.digital_maturity_score ?? lead.digital_maturity_score ?? null,
    lead_score: analysis.lead_score ?? enr.lead_score ?? lead.lead_score ?? null,
    outreach_priority: analysis.outreach_priority || enr.outreach_priority || lead.outreach_priority || '',
    opportunity_tags: Array.isArray(oppTagsArr) ? oppTagsArr.join(', ') : '',
    opportunities: Array.isArray(oppTextArr) ? oppTextArr.join('; ') : '',
    pain_hypothesis: enr.pain_hypothesis || lead.pain_hypothesis || '',
    confidence_score: enr.confidence_score ?? lead.confidence_score ?? null,
    enrichment_source: enr.enrichment_source || ''
  };
}

// === EXPORT: JSON ===
function exportJSON(leads, options = {}) {
  const { template = 'full', pretty = true } = options;
  const tmpl = TEMPLATES[template] || TEMPLATES.full;

  const flatLeads = leads.map(flattenLead);
  const filtered = flatLeads.map(lead => {
    const obj = {};
    for (const col of tmpl.columns) {
      obj[col] = lead[col] !== undefined ? lead[col] : '';
    }
    return obj;
  });

  return {
    format: 'json',
    template: tmpl.name,
    count: filtered.length,
    data: pretty ? JSON.stringify(filtered, null, 2) : JSON.stringify(filtered),
    filename: `leads-${template}-${new Date().toISOString().slice(0, 10)}.json`,
    contentType: 'application/json'
  };
}

// === EXPORT: CSV ===
function exportCSV(leads, options = {}) {
  const { template = 'full', delimiter = ',' } = options;
  const tmpl = TEMPLATES[template] || TEMPLATES.full;

  const flatLeads = leads.map(flattenLead);
  const lines = [];

  lines.push(tmpl.columns.map(c => `"${c}"`).join(delimiter));

  for (const lead of flatLeads) {
    const row = tmpl.columns.map(col => {
      let val = lead[col];
      if (val === null || val === undefined) val = '';
      val = String(val).replace(/"/g, '""');
      return `"${val}"`;
    });
    lines.push(row.join(delimiter));
  }

  return {
    format: 'csv',
    template: tmpl.name,
    count: flatLeads.length,
    data: lines.join('\n'),
    filename: `leads-${template}-${new Date().toISOString().slice(0, 10)}.csv`,
    contentType: 'text/csv'
  };
}

// === EXPORT: SQL ===
function exportSQL(leads, options = {}) {
  const { template = 'full', tableName = 'leads', dialect = 'mysql' } = options;
  const tmpl = TEMPLATES[template] || TEMPLATES.full;

  const flatLeads = leads.map(flattenLead);
  const lines = [];

  lines.push(`-- Lead Prospector API Export`);
  lines.push(`-- Generated: ${new Date().toISOString()}`);
  lines.push(`-- Template: ${tmpl.name}`);
  lines.push(`-- Records: ${flatLeads.length}`);
  lines.push(`-- Dialect: ${dialect}`);
  lines.push('');

  const colTypes = {
    id: 'VARCHAR(36)', company: 'VARCHAR(255)', company_legal_name: 'VARCHAR(255)',
    name: 'VARCHAR(255)', niche: 'VARCHAR(80)', category: 'VARCHAR(120)',
    email: 'VARCHAR(255)', phone: 'VARCHAR(50)', whatsapp: 'VARCHAR(50)',
    whatsapp_url: 'VARCHAR(255)', cnpj: 'VARCHAR(25)', company_size: 'VARCHAR(60)',
    website: 'VARCHAR(500)', city: 'VARCHAR(100)', uf: 'VARCHAR(10)',
    address: 'VARCHAR(500)', role: 'VARCHAR(100)', source: 'VARCHAR(50)',
    status: 'VARCHAR(30)', rating: 'DECIMAL(3,1)', reviews: 'INT',
    instagram_url: 'VARCHAR(500)', facebook_url: 'VARCHAR(500)',
    linkedin_url: 'VARCHAR(500)', twitter_url: 'VARCHAR(500)',
    youtube_url: 'VARCHAR(500)', tiktok_url: 'VARCHAR(500)',
    yelp_url: 'VARCHAR(500)', bbb_url: 'VARCHAR(500)',
    google_rating: 'DECIMAL(3,1)', google_reviews: 'INT',
    services_offered: 'TEXT', tech_stack: 'TEXT', systems_detected: 'TEXT',
    subdomains: 'TEXT', has_ssl: 'VARCHAR(5)', digital_maturity_score: 'INT',
    lead_score: 'INT', outreach_priority: 'VARCHAR(20)', opportunity_tags: 'TEXT',
    opportunities: 'TEXT', pain_hypothesis: 'TEXT',
    confidence_score: 'DECIMAL(4,2)', notes: 'TEXT',
    created_at: 'TIMESTAMP', updated_at: 'TIMESTAMP', enrichment_source: 'VARCHAR(50)'
  };

  const createCols = tmpl.columns.map(col => {
    const type = colTypes[col] || 'VARCHAR(255)';
    const nullable = col === 'id' ? 'NOT NULL PRIMARY KEY' : 'NULL';
    return ` \`${col}\` ${type} ${nullable}`;
  });

  if (dialect === 'postgresql') {
    lines.push(`CREATE TABLE IF NOT EXISTS "${tableName}" (`);
    lines.push(createCols.map(c => c.replace(/`/g, '"')).join(',\n'));
    lines.push(');');
  } else {
    lines.push(`CREATE TABLE IF NOT EXISTS \`${tableName}\` (`);
    lines.push(createCols.join(',\n'));
    lines.push(') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;');
  }
  lines.push('');

  const batchSize = 50;
  for (let i = 0; i < flatLeads.length; i += batchSize) {
    const batch = flatLeads.slice(i, i + batchSize);
    const colsStr = tmpl.columns.map(c => dialect === 'postgresql' ? `"${c}"` : `\`${c}\``).join(', ');

    const valuesRows = batch.map(lead => {
      const vals = tmpl.columns.map(col => {
        let val = lead[col];
        if (val === null || val === undefined || val === '') return 'NULL';
        if (typeof val === 'number') return val;
        val = String(val).replace(/'/g, "''");
        return `'${val}'`;
      });
      return ` (${vals.join(', ')})`;
    });

    if (dialect === 'postgresql') {
      lines.push(`INSERT INTO "${tableName}" (${colsStr}) VALUES`);
    } else {
      lines.push(`INSERT INTO \`${tableName}\` (${colsStr}) VALUES`);
    }
    lines.push(valuesRows.join(',\n') + ';');
    lines.push('');
  }

  return {
    format: 'sql',
    template: tmpl.name,
    dialect,
    tableName,
    count: flatLeads.length,
    data: lines.join('\n'),
    filename: `leads-${template}-${new Date().toISOString().slice(0, 10)}.sql`,
    contentType: 'application/sql'
  };
}

// === EXPORT: XLSX ===
async function exportXLSX(leads, options = {}) {
  const { template = 'full' } = options;
  const tmpl = TEMPLATES[template] || TEMPLATES.full;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Leads');

  const colWidths = {
    id: 12, company: 35, company_legal_name: 35, name: 25, niche: 22, category: 24,
    email: 30, phone: 18, whatsapp: 18, whatsapp_url: 28, cnpj: 20, company_size: 16,
    website: 35, city: 18, uf: 8, address: 40, role: 15, source: 18, status: 12,
    rating: 10, reviews: 10, instagram_url: 35, facebook_url: 35, linkedin_url: 35,
    twitter_url: 35, youtube_url: 35, tiktok_url: 35, yelp_url: 35, bbb_url: 35,
    google_rating: 14, google_reviews: 14, services_offered: 40, tech_stack: 38,
    systems_detected: 35, subdomains: 35, has_ssl: 8, digital_maturity_score: 16,
    lead_score: 14, outreach_priority: 14, opportunity_tags: 40, opportunities: 50,
    pain_hypothesis: 55, confidence_score: 12, notes: 40, created_at: 22,
    updated_at: 22, enrichment_source: 22
  };

  sheet.columns = tmpl.columns.map(col => ({
    header: col.replace(/_/g, ' ').toUpperCase(),
    key: col,
    width: colWidths[col] || 20
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1e40af' } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  headerRow.height = 28;

  const flatLeads = leads.map(flattenLead);
  for (const lead of flatLeads) {
    const rowData = {};
    for (const col of tmpl.columns) {
      rowData[col] = lead[col] !== undefined ? lead[col] : '';
    }
    const row = sheet.addRow(rowData);

    if (sheet.rowCount % 2 === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    }
  }

  sheet.autoFilter = { from: 'A1', to: `${String.fromCharCode(64 + Math.min(tmpl.columns.length, 26))}1` };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();

  return {
    format: 'xlsx',
    template: tmpl.name,
    count: flatLeads.length,
    buffer,
    filename: `leads-${template}-${new Date().toISOString().slice(0, 10)}.xlsx`,
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  };
}

// === MAIN EXPORT FUNCTION ===
async function exportLeads(format, options = {}) {
  const { filters = {}, template = 'full' } = options;

  let leads = storage.getAllLeads(filters);

  if (filters.limit) {
    leads = leads.slice(0, parseInt(filters.limit, 10));
  }

  switch (format.toLowerCase()) {
    case 'json':
      return exportJSON(leads, { template });
    case 'csv':
      return exportCSV(leads, { template, delimiter: options.delimiter });
    case 'sql':
      return exportSQL(leads, { template, tableName: options.tableName, dialect: options.dialect });
    case 'xlsx':
      return await exportXLSX(leads, { template });
    default:
      throw new Error(`Unsupported format: ${format}. Use: json, csv, sql, xlsx`);
  }
}

function listTemplates() {
  return Object.entries(TEMPLATES).map(([key, tmpl]) => ({
    id: key,
    name: tmpl.name,
    description: tmpl.description,
    columns_count: tmpl.columns.length,
    columns: tmpl.columns
  }));
}

module.exports = {
  exportLeads,
  exportJSON,
  exportCSV,
  exportSQL,
  exportXLSX,
  listTemplates,
  TEMPLATES
};
