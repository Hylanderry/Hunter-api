/**
 * Niche Presets, Segmented Qualification & Lead Scoring Engine
 * Identifies missing digital capabilities, scores leads (0-100), generates tailored
 * sales pitch / pain hypotheses, and filters leads by granular tech & opportunity criteria.
 */

const NICHE_PRESETS = {
  clinicas_saude: {
    id: 'clinicas_saude',
    name: 'Clínicas Médicas, Odontológicas e Saúde',
    keywords: [
      'clínica', 'clinica', 'odontologia', 'dentista', 'ortodontia', 'implante dentário',
      'harmonização', 'estética', 'dermatologia', 'fisioterapia', 'psicologia', 'nutrição',
      'consultório', 'exames', 'agendar consulta', 'convênios', 'medical', 'dental'
    ],
    expectedCategories: ['scheduling_vertical', 'chat_support', 'analytics_ads'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("agende" OR "consulta" OR "whatsapp")',
      'site:instagram.com "{nicho}" "{cidade}" ("wa.me" OR "linktr.ee" OR "agendamento")',
      '"{nicho}" "{cidade}" ("doctoralia" OR "feegow" OR "iclinic")'
    ],
    defaultSearchTerm: 'Clínica Odontológica'
  },
  beleza_barbearia: {
    id: 'beleza_barbearia',
    name: 'Salões de Beleza, Barbearias e Estética',
    keywords: [
      'barbearia', 'salão de beleza', 'esmalteria', 'estética facial', 'depilação',
      'lash', 'sobrancelha', 'spa', 'corte', 'barba', 'cabeleireiro', 'agende seu horário'
    ],
    expectedCategories: ['scheduling_vertical', 'chat_support'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("agende seu horário" OR "whatsapp")',
      'site:instagram.com "{nicho}" "{cidade}" ("trinks" OR "booksy" OR "appbarber" OR "wa.me")'
    ],
    defaultSearchTerm: 'Barbearia'
  },
  advocacia_contabilidade: {
    id: 'advocacia_contabilidade',
    name: 'Escritórios de Advocacia, Jurídico e Contabilidade',
    keywords: [
      'advocacia', 'advogado', 'escritório', 'jurídico', 'direito trabalhista',
      'direito previdenciário', 'direito civil', 'oab', 'contabilidade', 'contador',
      'assessoria contábil', 'abertura de empresa', 'consultoria tributária'
    ],
    expectedCategories: ['chat_support', 'crm_marketing', 'analytics_ads'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("fale com um especialista" OR "oab" OR "contato")',
      'site:linkedin.com/company "{nicho}" "{cidade}"'
    ],
    defaultSearchTerm: 'Escritório de Advocacia'
  },
  imobiliarias: {
    id: 'imobiliarias',
    name: 'Imobiliárias, Construtoras e Corretores',
    keywords: [
      'imobiliária', 'imobiliaria', 'imóveis', 'aluguel', 'venda de imóveis', 'apartamento',
      'casa', 'loteamento', 'construtora', 'incorporadora', 'creci', 'corretor'
    ],
    expectedCategories: ['scheduling_vertical', 'crm_marketing', 'chat_support', 'analytics_ads'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("creci" OR "imóveis" OR "venda e locação")',
      '"{nicho}" "{cidade}" ("vistasoft" OR "jetimob" OR "kenlo" OR "imoview")'
    ],
    defaultSearchTerm: 'Imobiliária'
  },
  ecommerce: {
    id: 'ecommerce',
    name: 'E-commerce e Lojas Virtuais',
    keywords: [
      'loja virtual', 'comprar', 'carrinho', 'frete grátis', 'parcelamento', 'pix',
      'entrega para todo brasil', 'catálogo', 'checkout', 'coleção', 'suplementos', 'moda'
    ],
    expectedCategories: ['ecommerce', 'payments', 'analytics_ads', 'crm_marketing'],
    dorkQueries: [
      '"{nicho}" ("nuvemshop" OR "lojaintegrada" OR "myshopify.com" OR "tray") "{cidade}"',
      '"{nicho}" "compre pelo whatsapp" "{cidade}"'
    ],
    defaultSearchTerm: 'Loja Virtual'
  },
  restaurantes_delivery: {
    id: 'restaurantes_delivery',
    name: 'Restaurantes, Delivery e Gastronomia',
    keywords: [
      'restaurante', 'pizzaria', 'hamburgueria', 'sushi', 'cardápio', 'cardapio',
      'delivery', 'peça agora', 'entrega', 'pedido online', 'ifood', 'rodízio'
    ],
    expectedCategories: ['scheduling_vertical', 'chat_support', 'analytics_ads'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("cardápio digital" OR "peça pelo whatsapp" OR "anota.ai" OR "goomer")',
      'site:instagram.com "{nicho}" "{cidade}" ("cardapioweb" OR "anota.ai" OR "ifood" OR "wa.me")'
    ],
    defaultSearchTerm: 'Restaurante Delivery'
  },
  saas_tecnologia: {
    id: 'saas_tecnologia',
    name: 'SaaS, Sistemas, Software Houses e Agências',
    keywords: [
      'software', 'sistema de gestão', 'erp', 'saas', 'plataforma', 'teste grátis',
      'demonstração', 'api', 'automação', 'agência digital', 'desenvolvimento web', 'ti'
    ],
    expectedCategories: ['crm_marketing', 'analytics_ads', 'chat_support'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("solicite uma demonstração" OR "teste grátis" OR "planos")',
      'inurl:app OR inurl:painel "{nicho}" "{cidade}"'
    ],
    defaultSearchTerm: 'Empresa de Software'
  },
  servicos_locais: {
    id: 'servicos_locais',
    name: 'Serviços Locais (Energia Solar, Climatização, Reformas, Oficinas)',
    keywords: [
      'energia solar', 'ar condicionado', 'climatização', 'hvac', 'ac repair', 'heating',
      'reforma', 'engenharia', 'arquitetura', 'dedetizadora', 'oficina mecânica',
      'estética automotiva', 'orçamento sem compromisso', 'manutenção', 'instalação'
    ],
    expectedCategories: ['chat_support', 'analytics_ads'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("solicite um orçamento" OR "orçamento grátis" OR "whatsapp")',
      'site:instagram.com "{nicho}" "{cidade}" "orçamento"'
    ],
    defaultSearchTerm: 'Energia Solar'
  },
  educacao_infoprodutos: {
    id: 'educacao_infoprodutos',
    name: 'Escolas, Cursos, Mentorias e Infoprodutos',
    keywords: [
      'curso', 'mentoria', 'escola', 'idiomas', 'matrículas abertas', 'treinamento',
      'pós-graduação', 'formação', 'certificado', 'aluno', 'hotmart', 'kiwify'
    ],
    expectedCategories: ['scheduling_vertical', 'analytics_ads', 'crm_marketing', 'chat_support'],
    dorkQueries: [
      '"{nicho}" "{cidade}" ("matrículas abertas" OR "inscreva-se" OR "fale com consultor")',
      '"{nicho}" ("hotmart" OR "kiwify" OR "memberkit" OR "cademi")'
    ],
    defaultSearchTerm: 'Escola de Cursos'
  }
};

/**
 * Automatically classify the closest niche from page text, title or category.
 */
function detectNicheFromContent({ text = '', title = '', category = '', requestedNiche = null } = {}) {
  if (requestedNiche && NICHE_PRESETS[requestedNiche]) {
    return { niche_id: requestedNiche, niche_name: NICHE_PRESETS[requestedNiche].name, matched_keywords: [] };
  }

  const corpus = `${title} ${category} ${text}`.toLowerCase();
  let bestId = null;
  let bestScore = 0;
  let bestKeywords = [];

  for (const [id, preset] of Object.entries(NICHE_PRESETS)) {
    const matched = preset.keywords.filter(kw => corpus.includes(kw.toLowerCase()));
    if (matched.length > bestScore) {
      bestScore = matched.length;
      bestId = id;
      bestKeywords = matched;
    }
  }

  if (bestId && bestScore >= 1) {
    return {
      niche_id: bestId,
      niche_name: NICHE_PRESETS[bestId].name,
      matched_keywords: bestKeywords.slice(0, 12)
    };
  }

  return {
    niche_id: requestedNiche || 'geral',
    niche_name: requestedNiche || 'Geral / Personalizado',
    matched_keywords: []
  };
}

/**
 * Compute Digital Maturity Score, Lead Score, Opportunity Tags & Tailored Pitch
 */
function evaluateLead(lead = {}, inspection = {}, options = {}) {
  const techByCategory = inspection.tech_by_category || {};
  const techStack = inspection.tech_stack || [];
  const health = inspection.health || {};
  const contacts = inspection.contacts || {};

  const website = lead.website || inspection.website || '';
  const hasRealWebsite = Boolean(website && !health.is_link_aggregator && !website.includes('instagram.com') && !website.includes('facebook.com') && !website.includes('wa.me'));
  const isLinkAggregator = Boolean(health.is_link_aggregator || (website && (website.includes('linktr.ee') || website.includes('bio.site') || website.includes('beacons.ai'))));

  const nicheInfo = detectNicheFromContent({
    text: `${inspection.text_excerpt || ''} ${(inspection.services_offered || []).join(' ')}`,
    title: inspection.page_title || lead.name || '',
    category: lead.category || '',
    requestedNiche: options.niche || lead.niche || null
  });

  const preset = NICHE_PRESETS[nicheInfo.niche_id] || null;

  // --- 1. DIGITAL MATURITY SCORE (0 - 100) ---
  let maturity = 0;
  if (hasRealWebsite) {
    maturity += 20;
    if (health.has_ssl) maturity += 10;
    if (health.is_mobile_friendly) maturity += 10;
    if (health.has_seo_meta) maturity += 10;
    if (health.has_structured_data) maturity += 5;
    if (health.response_time_ms && health.response_time_ms < 2500) maturity += 5;
  } else if (isLinkAggregator) {
    maturity += 8;
  }

  const trackingAudit = inspection.tracking_audit || {};
  const usesGtmOrServerSide = Boolean(trackingAudit.uses_gtm || trackingAudit.uses_server_side_gtm || (techByCategory.analytics_ads || []).some(t => t.includes('Tag Manager')));
  const hasCmpConsent = Boolean(trackingAudit.has_cmp_consent_banner || (techByCategory.analytics_ads || []).some(t => t.includes('Cookie Consent')));

  const hasAnalytics = (techByCategory.analytics_ads || []).some(t => t.includes('Analytics') || t.includes('Tag Manager') || t.includes('Clarity') || t.includes('Hotjar'));
  const hasAdsPixel = (techByCategory.analytics_ads || []).some(t => t.includes('Pixel') || t.includes('Ads') || t.includes('Insight')) || Boolean(trackingAudit.has_meta_domain_verification);
  const hasChat = (techByCategory.chat_support || []).length > 0 || Boolean(contacts.whatsapp || lead.whatsapp || contacts.whatsapp_url);
  const hasCrm = (techByCategory.crm_marketing || []).length > 0;
  const hasVerticalSystem = (techByCategory.scheduling_vertical || []).length > 0 || (techByCategory.ecommerce || []).length > 0;

  if (hasAnalytics) maturity += 10;
  if (hasAdsPixel) maturity += 10;
  if (hasChat) maturity += 8;
  if (hasCrm) maturity += 7;
  if (hasVerticalSystem) maturity += 5;

  maturity = Math.min(100, maturity);

  // --- 2. OPPORTUNITY TAGS & HUMAN INSIGHTS ---
  const opportunityTags = [];
  const opportunities = [];

  if (!website) {
    opportunityTags.push('no_website');
    opportunities.push('Empresa sem site próprio (oportunidade direta de criação de site/landing page)');
  } else if (isLinkAggregator || website.includes('instagram.com')) {
    opportunityTags.push('link_aggregator_only');
    opportunities.push('Usa apenas agregador de links/Instagram como site principal');
  } else {
    if (!health.has_ssl) {
      opportunityTags.push('no_ssl');
      opportunities.push('Site sem certificado HTTPS/SSL válido (alerta "Não Seguro" no navegador)');
    }
    if (!health.is_mobile_friendly && !health.is_spa_shell) {
      opportunityTags.push('not_mobile_friendly');
      opportunities.push('Site sem configuração responsiva (viewport mobile ausente)');
    }
    if (!health.has_seo_meta && !health.is_spa_shell) {
      opportunityTags.push('weak_seo');
      opportunities.push('SEO básico incompleto (título ou meta description ausentes/curtos)');
    }
    if (health.response_time_ms && health.response_time_ms > 5000) {
      opportunityTags.push('slow_website');
      opportunities.push(`Tempo de resposta elevado no carregamento inicial (${health.response_time_ms}ms)`);
    }
    if (!hasAnalytics && !hasCmpConsent) {
      opportunityTags.push('no_analytics');
      opportunities.push('Sem Google Analytics 4 ou Tag Manager detectado no HTML público');
    }
    if (hasAdsPixel) {
      opportunityTags.push('runs_paid_ads');
    } else if (usesGtmOrServerSide || hasCmpConsent) {
      // Never claim "no pixel" when GTM, Server-Side Tracking or LGPD CMP is present
      opportunityTags.push('tracking_via_gtm_or_cmp');
    } else {
      opportunityTags.push('no_ads_pixel');
      opportunities.push('Sem pixels públicos de remarketing/tráfego pago detectados no HTML');
    }
    if (!hasChat && !health.is_spa_shell) {
      opportunityTags.push('no_chat_widget');
      opportunities.push('Sem botão/widget de WhatsApp ou chatbot de atendimento detectado');
    }
    if (!hasCrm) {
      opportunityTags.push('no_public_crm_script');
    }
    if (preset && preset.expectedCategories.includes('scheduling_vertical') && (techByCategory.scheduling_vertical || []).length === 0) {
      opportunityTags.push('no_scheduling_system');
      opportunities.push(`Sem sistema online de agendamento/gestão integrado para ${preset.name}`);
    }
    if (techStack.includes('Wix') || techStack.includes('Blogger') || techStack.includes('Google Sites')) {
      opportunityTags.push('legacy_cms_or_builder');
      opportunities.push(`Site construído em plataforma limitada (${techStack.filter(t => ['Wix', 'Blogger', 'Google Sites'].includes(t)).join(', ')})`);
    }
  }

  // Positive / qualification tags
  const email = contacts.primary_email || lead.email || inspection.email_found;
  const phone = contacts.primary_phone || lead.phone || inspection.phone_found;
  const whatsapp = contacts.whatsapp || lead.whatsapp;
  const cnpj = contacts.cnpj || lead.cnpj;
  const rating = Number(lead.rating || inspection.google_rating || 0);
  const reviews = Number(lead.reviews || inspection.google_reviews || 0);

  if (whatsapp) opportunityTags.push('has_whatsapp');
  if (email) opportunityTags.push('has_email');
  if (cnpj) opportunityTags.push('has_cnpj');
  if ((inspection.subdomains || []).length > 0) opportunityTags.push('has_subdomains');

  if (rating >= 4.3 && reviews >= 15 && maturity < 50) {
    opportunityTags.push('high_reputation_low_digital');
    opportunities.push(`Alta reputação (${rating}★ com ${reviews} avaliações), mas baixa maturidade digital (${maturity}/100)`);
  }

  // --- 3. LEAD SCORE (0 - 100) ---
  let leadScore = 0;

  // Contactability (up to 45 pts)
  if (whatsapp) leadScore += 18;
  else if (phone) leadScore += 12;

  if (email) leadScore += 14;
  if (cnpj) leadScore += 6;

  const socialCount = Object.values(inspection.social_links || {}).filter(Boolean).length;
  if (socialCount >= 2) leadScore += 7;
  else if (socialCount === 1) leadScore += 4;

  // Reputation / Business Activity (up to 25 pts)
  if (reviews >= 50) leadScore += 15;
  else if (reviews >= 15) leadScore += 10;
  else if (reviews >= 3) leadScore += 5;

  if (rating >= 4.5) leadScore += 10;
  else if (rating >= 4.0) leadScore += 6;

  // Commercial Opportunity Fit (up to 30 pts)
  if (opportunityTags.includes('high_reputation_low_digital')) leadScore += 15;
  if (opportunityTags.includes('no_website') || opportunityTags.includes('link_aggregator_only')) leadScore += 12;
  if (opportunityTags.includes('no_ads_pixel') || opportunityTags.includes('no_scheduling_system') || opportunityTags.includes('no_chat_widget')) leadScore += 10;
  if (opportunityTags.includes('runs_paid_ads')) leadScore += 8; // Already invests in marketing

  // Custom keyword bonus
  if (Array.isArray(options.keywords) && options.keywords.length > 0) {
    const fullText = `${lead.company || ''} ${inspection.page_title || ''} ${inspection.meta_description || ''} ${inspection.text_excerpt || ''}`.toLowerCase();
    const hits = options.keywords.filter(k => fullText.includes(String(k).toLowerCase()));
    if (hits.length > 0) leadScore += Math.min(10, hits.length * 4);
  }

  leadScore = Math.min(100, leadScore);

  // Outreach Priority
  const outreachPriority = leadScore >= 70 ? 'hot' : leadScore >= 45 ? 'warm' : 'cold';

  // Automatic Pain Hypothesis (Sales Angle)
  let painHypothesis = '';
  if (opportunityTags.includes('no_website') || opportunityTags.includes('link_aggregator_only')) {
    painHypothesis = `A empresa já possui demanda ativa${reviews ? ` (${reviews} avaliações)` : ''}, mas depende de redes sociais/agregador sem site próprio de alta conversão.`;
  } else if (opportunityTags.includes('no_ads_pixel') && opportunityTags.includes('no_crm_automation')) {
    painHypothesis = 'Possui site ativo, mas perde visitantes por não fazer rastreamento de anúncios (Pixel) nem captura automatizada de leads (CRM).';
  } else if (opportunityTags.includes('no_scheduling_system')) {
    painHypothesis = `Atua em ${nicheInfo.niche_name}, mas não oferece sistema de agendamento/atendimento automatizado online no site.`;
  } else if (opportunities.length > 0) {
    painHypothesis = opportunities.slice(0, 2).join('. ') + '.';
  } else {
    painHypothesis = 'Operação digital estruturada; abordagem recomendada para escala, IA/automação avançada ou integração de sistemas.';
  }

  return {
    niche: nicheInfo.niche_id,
    niche_name: nicheInfo.niche_name,
    matched_niche_keywords: nicheInfo.matched_keywords,
    digital_maturity_score: maturity,
    lead_score: leadScore,
    outreach_priority: outreachPriority,
    opportunity_tags: [...new Set(opportunityTags)],
    opportunities,
    pain_hypothesis: painHypothesis
  };
}

/**
 * Check if an evaluated lead + inspection matches advanced segmentation criteria.
 */
function matchesSegmentation(lead = {}, enrichment = {}, filters = {}) {
  if (!filters || Object.keys(filters).length === 0) return { matches: true, reasons: [] };

  const reasons = [];
  const techStackLower = (enrichment.tech_stack || lead.tech_stack || []).map(t => t.toLowerCase());
  const systemsLower = (enrichment.systems_detected || lead.systems_detected || []).map(t => t.toLowerCase());
  const allTechLower = [...new Set([...techStackLower, ...systemsLower])];
  const categoriesPresent = Object.keys(enrichment.tech_by_category || lead.tech_by_category || {});
  const oppTags = enrichment.opportunity_tags || lead.opportunity_tags || [];

  // 1. Required technologies/systems (e.g. ["WordPress"] or ["Shopify"])
  if (Array.isArray(filters.requiredTech) && filters.requiredTech.length > 0) {
    const mode = filters.requiredTechMode === 'all' ? 'every' : 'some';
    const ok = filters.requiredTech[mode](reqTech =>
      allTechLower.some(t => t.includes(String(reqTech).toLowerCase()))
    );
    if (!ok) reasons.push(`missing_required_tech:${filters.requiredTech.join(',')}`);
  }

  // 2. Missing / Excluded technologies (e.g. find sites WITHOUT Meta Pixel or RD Station)
  const missingTech = filters.missingTech || filters.excludedTech;
  if (Array.isArray(missingTech) && missingTech.length > 0) {
    const hasForbidden = missingTech.some(ex =>
      allTechLower.some(t => t.includes(String(ex).toLowerCase()))
    );
    if (hasForbidden) reasons.push(`has_excluded_tech:${missingTech.join(',')}`);
  }

  // 3. Required tech categories (e.g. ["ecommerce"])
  if (Array.isArray(filters.requiredCategories) && filters.requiredCategories.length > 0) {
    const ok = filters.requiredCategories.every(cat => categoriesPresent.includes(cat));
    if (!ok) reasons.push(`missing_category:${filters.requiredCategories.join(',')}`);
  }

  // 4. Missing tech categories (e.g. ["scheduling_vertical", "chat_support"])
  if (Array.isArray(filters.missingCategories) && filters.missingCategories.length > 0) {
    const hasCat = filters.missingCategories.some(cat => (enrichment.tech_by_category?.[cat] || []).length > 0);
    if (hasCat) reasons.push(`already_has_category:${filters.missingCategories.join(',')}`);
  }

  // 5. Opportunity tags (e.g. ["no_website", "high_reputation_low_digital", "no_ads_pixel"])
  if (Array.isArray(filters.opportunityTags) && filters.opportunityTags.length > 0) {
    const mode = filters.opportunityMode === 'all' ? 'every' : 'some';
    const ok = filters.opportunityTags[mode](tag => oppTags.includes(tag));
    if (!ok) reasons.push(`missing_opportunity_tag:${filters.opportunityTags.join(',')}`);
  }

  // 6. Contact & Entity flags (tri-state: true = required, false = excluded, undefined/null = neutral)
  const hasPhone = Boolean(lead.phone || enrichment.phone_found || lead.whatsapp || enrichment.whatsapp);
  const hasWhatsapp = Boolean(lead.whatsapp || enrichment.whatsapp || oppTags.includes('has_whatsapp'));
  const hasEmail = Boolean(lead.email || enrichment.email_found || oppTags.includes('has_email'));
  const hasWebsite = Boolean((lead.website || enrichment.website) && !oppTags.includes('no_website'));
  const hasCnpj = Boolean(lead.cnpj || enrichment.cnpj || oppTags.includes('has_cnpj'));
  const socialLinksObj = enrichment.social_links || lead.social_links || {};
  const detectedSocialKeys = [
    ...Object.keys(socialLinksObj).filter((k) => Boolean(socialLinksObj[k])),
    ...['instagram_url', 'facebook_url', 'linkedin_url', 'tiktok_url', 'youtube_url', 'twitter_url', 'threads_url', 'pinterest_url'].filter(
      (k) => Boolean(lead[k] || enrichment[k]),
    ),
  ];
  const uniqueSocialKeys = [...new Set(detectedSocialKeys)];
  const hasSocial = uniqueSocialKeys.length > 0;

  if (filters.hasPhone === true && !hasPhone) reasons.push('missing_phone');
  if (filters.hasPhone === false && hasPhone) reasons.push('already_has_phone');
  if (filters.hasWhatsapp === true && !hasWhatsapp) reasons.push('missing_whatsapp');
  if (filters.hasWhatsapp === false && hasWhatsapp) reasons.push('already_has_whatsapp');
  if (filters.hasEmail === true && !hasEmail) reasons.push('missing_email');
  if (filters.hasEmail === false && hasEmail) reasons.push('already_has_email');
  if (filters.hasWebsite === true && !hasWebsite) reasons.push('missing_website');
  if (filters.hasWebsite === false && hasWebsite) reasons.push('already_has_website');
  if (filters.hasSocial === true && !hasSocial) reasons.push('missing_social');
  if (filters.hasSocial === false && hasSocial) reasons.push('already_has_social');
  if (filters.hasCnpj === true && !hasCnpj) reasons.push('missing_cnpj');
  if (filters.hasCnpj === false && hasCnpj) reasons.push('already_has_cnpj');

  if (Array.isArray(filters.requiredSocials) && filters.requiredSocials.length > 0) {
    const ok = filters.requiredSocials.some((rs) =>
      uniqueSocialKeys.some((k) => k.toLowerCase().includes(String(rs).toLowerCase())),
    );
    if (!ok) reasons.push(`missing_social_platform:${filters.requiredSocials.join(',')}`);
  }

  // 7. Numeric thresholds (distinguish null/missing from 0)
  const rawRating = lead.rating ?? enrichment.google_rating ?? null;
  const rawReviews = lead.reviews ?? enrichment.google_reviews ?? null;
  const rating = rawRating !== null && rawRating !== undefined && rawRating !== '' ? Number(rawRating) : null;
  const reviews = rawReviews !== null && rawReviews !== undefined && rawReviews !== '' ? Number(rawReviews) : null;
  const leadScore = Number(enrichment.lead_score ?? lead.lead_score ?? 0);
  const maturityScore = Number(enrichment.digital_maturity_score ?? lead.digital_maturity_score ?? 0);

  if (filters.minRating !== undefined && filters.minRating !== null && filters.minRating !== '') {
    if (rating === null || rating < Number(filters.minRating)) reasons.push(`rating_below_${filters.minRating}`);
  }
  if (filters.maxRating !== undefined && filters.maxRating !== null && filters.maxRating !== '') {
    if (rating !== null && rating > Number(filters.maxRating)) reasons.push(`rating_above_${filters.maxRating}`);
  }
  if (filters.minReviews !== undefined && filters.minReviews !== null && filters.minReviews !== '') {
    if (reviews === null || reviews < Number(filters.minReviews)) reasons.push(`reviews_below_${filters.minReviews}`);
  }
  if (filters.maxReviews !== undefined && filters.maxReviews !== null && filters.maxReviews !== '') {
    if (reviews !== null && reviews > Number(filters.maxReviews)) reasons.push(`reviews_above_${filters.maxReviews}`);
  }
  if (filters.minLeadScore && leadScore < Number(filters.minLeadScore)) reasons.push(`lead_score_below_${filters.minLeadScore}`);
  if (filters.maxMaturityScore !== undefined && filters.maxMaturityScore !== null && maturityScore > Number(filters.maxMaturityScore)) {
    reasons.push(`maturity_above_${filters.maxMaturityScore}`);
  }

  // 8. Keyword inclusion / exclusion
  const searchableText = [
    lead.company, lead.name, lead.category, lead.address, lead.notes,
    enrichment.page_title, enrichment.meta_description, enrichment.text_excerpt,
    ...(enrichment.services_offered || [])
  ].filter(Boolean).join(' ').toLowerCase();

  if (Array.isArray(filters.mustContainKeywords) && filters.mustContainKeywords.length > 0) {
    const ok = filters.mustContainKeywords.some(kw => searchableText.includes(String(kw).toLowerCase()));
    if (!ok) reasons.push('missing_keywords');
  }

  if (Array.isArray(filters.excludeKeywords) && filters.excludeKeywords.length > 0) {
    const hit = filters.excludeKeywords.some(kw => searchableText.includes(String(kw).toLowerCase()));
    if (hit) reasons.push('matched_excluded_keyword');
  }

  return {
    matches: reasons.length === 0,
    reasons
  };
}

function listNichePresets() {
  return Object.values(NICHE_PRESETS).map(p => ({
    id: p.id,
    name: p.name,
    defaultSearchTerm: p.defaultSearchTerm,
    expectedCategories: p.expectedCategories,
    keywordsSample: p.keywords.slice(0, 8),
    dorkTemplates: p.dorkQueries
  }));
}

module.exports = {
  NICHE_PRESETS,
  detectNicheFromContent,
  evaluateLead,
  matchesSegmentation,
  listNichePresets
};
