/**
 * Brazilian CNPJ Corporate Enricher (Zero Paid API Keys)
 * Uses BrasilAPI with automatic fallback to ReceitaWS / CNPJ.ws + in-memory cache.
 * Enriches company legal name, trade name, size (porte), CNAE, founding date, city/UF, and partners (QSA).
 */
const axios = require('axios');
const { isValidCnpj, formatCnpj } = require('../deep-crawler');

const cnpjCache = new Map();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

async function enrichCnpj(rawCnpj) {
  const digits = String(rawCnpj || '').replace(/\D/g, '');
  if (!isValidCnpj(digits)) {
    return { valid: false, error: 'Invalid CNPJ checksum or length' };
  }

  const cached = cnpjCache.get(digits);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  // Primary: BrasilAPI
  try {
    const res = await axios.get(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
      timeout: 8000,
      headers: { 'Accept': 'application/json', 'User-Agent': 'HunterLeadProspector/2.5' }
    });

    const d = res.data || {};
    const normalized = {
      valid: true,
      cnpj: formatCnpj(digits),
      cnpj_digits: digits,
      razao_social: d.razao_social || null,
      nome_fantasia: d.nome_fantasia || null,
      situacao_cadastral: d.descricao_situacao_cadastral || null,
      porte: d.porte || null,
      capital_social: d.capital_social ?? null,
      cnae_fiscal: d.cnae_fiscal || null,
      cnae_descricao: d.cnae_fiscal_descricao || null,
      data_inicio_atividade: d.data_inicio_atividade || null,
      municipio: d.municipio || null,
      uf: d.uf || null,
      cep: d.cep || null,
      telefone_receita: d.ddd_telefone_1 || null,
      email_receita: d.email ? String(d.email).toLowerCase() : null,
      socios: Array.isArray(d.qsa)
        ? d.qsa.map(s => ({
            nome: s.nome_socio,
            qualificacao: s.qualificacao_socio
          })).slice(0, 10)
        : [],
      provider: 'brasilapi'
    };

    cnpjCache.set(digits, { ts: Date.now(), data: normalized });
    return normalized;
  } catch (primaryErr) {
    // Fallback: publica.cnpj.ws
    try {
      const res2 = await axios.get(`https://publica.cnpj.ws/cnpj/${digits}`, {
        timeout: 8000,
        headers: { 'Accept': 'application/json', 'User-Agent': 'HunterLeadProspector/2.5' }
      });
      const d = res2.data || {};
      const est = d.estabelecimento || {};
      const normalized = {
        valid: true,
        cnpj: formatCnpj(digits),
        cnpj_digits: digits,
        razao_social: d.razao_social || null,
        nome_fantasia: est.nome_fantasia || null,
        situacao_cadastral: est.situacao_cadastral || null,
        porte: d.porte?.descricao || null,
        capital_social: d.capital_social ? parseFloat(d.capital_social) : null,
        cnae_fiscal: est.atividade_principal?.id || null,
        cnae_descricao: est.atividade_principal?.descricao || null,
        data_inicio_atividade: est.data_inicio_atividade || null,
        municipio: est.cidade?.nome || null,
        uf: est.estado?.sigla || null,
        cep: est.cep || null,
        telefone_receita: est.ddd1 && est.telefone1 ? `${est.ddd1}${est.telefone1}` : null,
        email_receita: est.email ? String(est.email).toLowerCase() : null,
        socios: Array.isArray(d.socios)
          ? d.socios.map(s => ({
              nome: s.nome,
              qualificacao: s.qualificacao_socio?.descricao || null
            })).slice(0, 10)
          : [],
        provider: 'cnpj_ws'
      };

      cnpjCache.set(digits, { ts: Date.now(), data: normalized });
      return normalized;
    } catch (fallbackErr) {
      return {
        valid: true,
        cnpj: formatCnpj(digits),
        cnpj_digits: digits,
        lookup_failed: true,
        error: primaryErr.message
      };
    }
  }
}

module.exports = {
  enrichCnpj
};
