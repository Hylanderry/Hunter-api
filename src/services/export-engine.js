/**
 * Export Engine - Multi-format output (JSON, CSV, XLSX, SQL)
 * Supports template selection and custom column mapping
 */
const ExcelJS = require('exceljs');
const storage = require('./storage');

// === TEMPLATE DEFINITIONS ===
const TEMPLATES = {
 full: {
 name: 'Completo',
 description: 'Todos os campos disponíveis (28 colunas)',
 columns: [
 'id', 'company', 'name', 'email', 'phone', 'website', 'city', 'address',
 'role', 'source', 'status', 'rating', 'reviews', 'instagram_url',
 'facebook_url', 'linkedin_url', 'twitter_url', 'youtube_url', 'tiktok_url',
 'yelp_url', 'bbb_url', 'google_rating', 'google_reviews', 'services_offered',
 'tech_stack', 'years_in_business', 'license_number', 'has_ssl',
 'digital_maturity_score', 'outreach_priority', 'opportunities',
 'confidence_score', 'notes', 'created_at', 'updated_at'
 ]
 },
 outreach: {
 name: 'Outreach',
 description: 'Campos essenciais para prospecção (12 colunas)',
 columns: [
 'company', 'name', 'email', 'phone', 'city', 'website',
 'instagram_url', 'linkedin_url', 'services_offered',
 'digital_maturity_score', 'outreach_priority', 'confidence_score'
 ]
 },
 crm: {
 name: 'CRM Import',
 description: 'Formato compatível com CRM (15 colunas)',
 columns: [
 'company', 'name', 'email', 'phone', 'website', 'city', 'address',
 'role', 'source', 'status', 'rating', 'reviews',
 'services_offered', 'notes', 'created_at'
 ]
 },
 minimal: {
 name: 'Minimal',
 description: 'Apenas dados básicos (6 colunas)',
 columns: ['company', 'name', 'email', 'phone', 'city', 'source']
 },
 enrichment: {
 name: 'Enriquecimento',
 description: 'Focado em dados enriquecidos (18 colunas)',
 columns: [
 'company', 'email', 'phone', 'website', 'instagram_url', 'facebook_url',
 'linkedin_url', 'twitter_url', 'youtube_url', 'yelp_url',
 'google_rating', 'google_reviews', 'services_offered', 'tech_stack',
 'has_ssl', 'digital_maturity_score', 'confidence_score', 'enrichment_source'
 ]
 }
};

// === HELPER: Flatten lead + enrichments ===
function flattenLead(lead) {
 const enrichments = storage.getEnrichments(lead.id);
 const enr = enrichments && enrichments.length > 0 ? enrichments[enrichments.length - 1] : {};
 const analysis = enr.analysis || {};

 return {
 ...lead,
 email: enr.email_found || lead.email || '',
 phone: enr.phone_found || lead.phone || '',
 website: enr.website || lead.website || '',
 instagram_url: enr.instagram_url || '',
 facebook_url: enr.facebook_url || '',
 linkedin_url: enr.linkedin_url || '',
 twitter_url: enr.twitter_url || '',
 youtube_url: enr.youtube_url || '',
 tiktok_url: enr.tiktok_url || '',
 yelp_url: enr.yelp_url || '',
 bbb_url: enr.bbb_url || '',
 google_rating: enr.google_rating || null,
 google_reviews: enr.google_reviews_count || null,
 services_offered: Array.isArray(enr.services_offered) ? enr.services_offered.join(', ') : '',
 tech_stack: Array.isArray(enr.tech_stack) ? enr.tech_stack.join(', ') : '',
 years_in_business: enr.years_in_business || null,
 license_number: enr.license_number || '',
 has_ssl: enr.has_ssl ? 'Yes' : 'No',
 digital_maturity_score: analysis.digital_maturity_score || enr.digital_maturity_score || null,
 outreach_priority: analysis.outreach_priority || '',
 opportunities: Array.isArray(analysis.opportunities) ? analysis.opportunities.join('; ') : '',
 confidence_score: enr.confidence_score || null,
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

 // Header
 lines.push(tmpl.columns.map(c => `"${c}"`).join(delimiter));

 // Rows
 for (const lead of flatLeads) {
 const row = tmpl.columns.map(col => {
 let val = lead[col];
 if (val === null || val === undefined) val = '';
 // Escape quotes and wrap in quotes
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

 // Comment header
 lines.push(`-- Lead Prospector API Export`);
 lines.push(`-- Generated: ${new Date().toISOString()}`);
 lines.push(`-- Template: ${tmpl.name}`);
 lines.push(`-- Records: ${flatLeads.length}`);
 lines.push(`-- Dialect: ${dialect}`);
 lines.push('');

 // CREATE TABLE
 const colTypes = {
 id: 'VARCHAR(36)', company: 'VARCHAR(255)', name: 'VARCHAR(255)',
 email: 'VARCHAR(255)', phone: 'VARCHAR(50)', website: 'VARCHAR(500)',
 city: 'VARCHAR(100)', address: 'VARCHAR(500)', role: 'VARCHAR(100)',
 source: 'VARCHAR(50)', status: 'VARCHAR(30)', rating: 'DECIMAL(3,1)',
 reviews: 'INT', instagram_url: 'VARCHAR(500)', facebook_url: 'VARCHAR(500)',
 linkedin_url: 'VARCHAR(500)', twitter_url: 'VARCHAR(500)',
 youtube_url: 'VARCHAR(500)', tiktok_url: 'VARCHAR(500)',
 yelp_url: 'VARCHAR(500)', bbb_url: 'VARCHAR(500)',
 google_rating: 'DECIMAL(3,1)', google_reviews: 'INT',
 services_offered: 'TEXT', tech_stack: 'VARCHAR(500)',
 years_in_business: 'INT', license_number: 'VARCHAR(100)',
 has_ssl: 'VARCHAR(5)', digital_maturity_score: 'INT',
 outreach_priority: 'VARCHAR(20)', opportunities: 'TEXT',
 confidence_score: 'DECIMAL(4,2)', notes: 'TEXT',
 created_at: 'TIMESTAMP', updated_at: 'TIMESTAMP',
 enrichment_source: 'VARCHAR(50)'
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

 // INSERT statements (batch of 50)
 const batchSize = 50;
 for (let i = 0; i < flatLeads.length; i += batchSize) {
 const batch = flatLeads.slice(i, i + batchSize);
 const colsStr = tmpl.columns.map(c => dialect === 'postgresql' ? `"${c}"` : `\`${c}\``).join(', ');

 const valuesRows = batch.map(lead => {
 const vals = tmpl.columns.map(col => {
 let val = lead[col];
 if (val === null || val === undefined || val === '') return 'NULL';
 if (typeof val === 'number') return val;
 // Escape single quotes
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

 // Column definitions with widths
 const colWidths = {
 id: 12, company: 35, name: 25, email: 30, phone: 18, website: 35,
 city: 18, address: 40, role: 15, source: 18, status: 12, rating: 10,
 reviews: 10, instagram_url: 35, facebook_url: 35, linkedin_url: 35,
 twitter_url: 35, youtube_url: 35, tiktok_url: 35, yelp_url: 35,
 bbb_url: 35, google_rating: 14, google_reviews: 14,
 services_offered: 45, tech_stack: 35, years_in_business: 16,
 license_number: 18, has_ssl: 8, digital_maturity_score: 16,
 outreach_priority: 12, opportunities: 50, confidence_score: 12,
 notes: 40, created_at: 22, updated_at: 22, enrichment_source: 20
 };

 sheet.columns = tmpl.columns.map(col => ({
 header: col.replace(/_/g, ' ').toUpperCase(),
 key: col,
 width: colWidths[col] || 20
 }));

 // Style header
 const headerRow = sheet.getRow(1);
 headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
 headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1e40af' } };
 headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
 headerRow.height = 28;

 // Add data
 const flatLeads = leads.map(flattenLead);
 for (const lead of flatLeads) {
 const rowData = {};
 for (const col of tmpl.columns) {
 rowData[col] = lead[col] !== undefined ? lead[col] : '';
 }
 const row = sheet.addRow(rowData);

 // Alternate row colors
 if (sheet.rowCount % 2 === 0) {
 row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
 }
 }

 // Auto filter and freeze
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

 // Get leads with optional filters
 let leads = storage.getAllLeads();

 if (filters.status) {
 leads = leads.filter(l => l.status === filters.status);
 }
 if (filters.source) {
 leads = leads.filter(l => l.source === filters.source);
 }
 if (filters.city) {
 leads = leads.filter(l => l.city?.toLowerCase().includes(filters.city.toLowerCase()));
 }
 if (filters.limit) {
 leads = leads.slice(0, parseInt(filters.limit));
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

// === LIST AVAILABLE TEMPLATES ===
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