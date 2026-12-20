/**
 * Sales Psychology & Behavioral Copy Engine (Trax Company)
 *
 * Combina leitura comportamental do lead ("mentalista" ético: espelhamento de tom,
 * calibragem de perfil decisor, desarmamento de objeções) com técnicas de venda
 * B2B (SPIN Selling, micro-compromisso, prova social e ancoragem de valor)
 * para gerar e evoluir variações de e-mail A/B/C/D.
 */

const PORTFOLIO_URL = 'behance.net/traxcompany';
const WHATSAPP_DISPLAY = '(83) 98780-7368';

const VARIANTS = {
  V1_apresentacao_completa: {
    id: 'V1_apresentacao_completa',
    name: 'Apresentação Completa (CV + Trax Company)',
    technique: 'Autoridade + Amplitude Ponta a Ponta',
    build({ company, niche }) {
      const seg = niche || 'empresas';
      return {
        subject: `Apresentação Trax Company — estrutura digital para a ${company}`,
        body: `Olá, equipe da ${company}! Tudo bem?\n\nMe chamo Nicolas Ackley, da Trax Company (atuo desde 2023 com performance, tecnologia e estruturação comercial digital). Estou entrando em contato para me apresentar e colocar nossa estrutura à disposição de vocês no segmento de ${seg}.\n\nHoje entregamos uma operação ponta a ponta para empresas que querem crescer com previsibilidade, sem depender de vários fornecedores:\n- Tráfego pago e performance (Meta Ads, Google Ads, TikTok e LinkedIn Ads);\n- Rastreamento avançado e dashboards de dados (Pixels, GTM, UTMs e Looker Studio);\n- Criação de sites, landing pages e funis/quiz de alta conversão;\n- Automações de atendimento e agendamento (ManyChat, n8n, integrações via API);\n- Desenvolvimento de sistemas de CRM próprios, painéis e soluções SaaS sob medida;\n- Edição de vídeo e criativos para redes sociais e anúncios (portfólio: ${PORTFOLIO_URL}).\n\nSe fizer sentido conversar sobre alguma dessas frentes ou se quiserem ver exemplos práticos do que já entregamos, é só responder por aqui ou chamar no WhatsApp: ${WHATSAPP_DISPLAY}.\n\nAbraço,\nNicolas Ackley | Trax Company\nPortfólio: ${PORTFOLIO_URL}`
      };
    }
  },

  V2_spin_diagnostico_leve: {
    id: 'V2_spin_diagnostico_leve',
    name: 'SPIN Pergunta Aberta (Zero Atrito)',
    technique: 'SPIN Selling — Pergunta de Situação sem acusar erros',
    build({ company, niche }) {
      const seg = niche || 'seu segmento';
      return {
        subject: `${company} — uma pergunta rápida sobre aquisição e atendimento`,
        body: `Olá, pessoal da ${company}! Tudo bem?\n\nSou o Nicolas Ackley, da Trax Company. Atuamos junto a operações de ${seg} conectando tráfego pago (Meta/Google/TikTok), criação de sites, edição de vídeo para redes sociais (${PORTFOLIO_URL}), automações de atendimento/agendamento e sistemas de CRM próprios.\n\nSó por curiosidade profissional: hoje vocês já tocam essa parte de anúncios, vídeo e automação de atendimento dentro de casa ou contam com parceiro externo em alguma dessas frentes?\n\nSe puder me dizer também com quem falo por aí, já deixo anotado caso faça sentido trocarmos uma ideia rápida.\n\nAbraço,\nNicolas Ackley | Trax Company\nWhatsApp: ${WHATSAPP_DISPLAY}`
      };
    }
  },

  V3_micro_compromisso_curto: {
    id: 'V3_micro_compromisso_curto',
    name: 'Micro-Compromisso Ultra-Curto (1-para-1)',
    technique: 'Pattern Interrupt + Pedido de Direcionamento (descobre o decisor)',
    build({ company }) {
      return {
        subject: `Contato rápido — ${company} x Trax Company`,
        body: `Olá, equipe da ${company}! Tudo bem?\n\nMe chamo Nicolas Ackley (Trax Company). Trabalhamos com gestão de tráfego pago, edição de vídeo para redes sociais (${PORTFOLIO_URL}), criação de sites, automações no atendimento/agendamento e desenvolvimento de CRMs próprios.\n\nQuem costuma cuidar dessa frente de marketing e comercial aí na ${company}?\n\nSe quiserem, posso enviar nosso portfólio e alguns exemplos práticos sem compromisso.\n\nAbraço,\nNicolas Ackley | Trax Company\nWhatsApp: ${WHATSAPP_DISPLAY}`
      };
    }
  },

  V4_prova_portfolio_crm: {
    id: 'V4_prova_portfolio_crm',
    name: 'Foco Portfólio + CRM/Automação Própria',
    technique: 'Ancoragem de Valor (Criativo + Engenharia)',
    build({ company, niche }) {
      const seg = niche || 'empresas B2B e locais';
      return {
        subject: `Trax Company (${PORTFOLIO_URL}) — parceria com a ${company}`,
        body: `Olá, equipe da ${company}! Tudo bem?\n\nAqui é o Nicolas Ackley, da Trax Company. Acompanhamos o mercado de ${seg} e queria deixar nosso contato apresentado.\n\nDiferente de agências comuns que só apertam botão de anúncio, nós unimos a ponta criativa (edição de vídeo para redes sociais e anúncios + sites de alta conversão) com a ponta técnica (automações de atendimento e agendamento via n8n/ManyChat, tráfego pago e sistemas de CRM próprios sob medida).\n\nVocê pode conferir parte dos nossos trabalhos em ${PORTFOLIO_URL}.\n\nCaso tenham alguma demanda aberta ou queiram avaliar uma frente específica nos próximos meses, com quem devo falar por aí?\n\nAbraço,\nNicolas Ackley | Trax Company\nWhatsApp: ${WHATSAPP_DISPLAY}`
      };
    }
  }
};

/**
 * Extrai o primeiro nome provável a partir do cabeçalho From ou da assinatura do e-mail.
 */
function extractContactName(fromHeader = '', bodyText = '') {
  // 1) Tenta extrair do From: "Franklin Roulf <franklin@...>"
  const fromMatch = String(fromHeader).match(/^"?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s]{1,40}?)"?\s*</);
  if (fromMatch) {
    const raw = fromMatch[1].trim();
    const first = raw.split(/\s+/)[0];
    if (first && !/^(contato|comercial|atendimento|equipe|suporte|mail|postmaster|noreply|no-reply)$/i.test(first)) {
      return raw;
    }
  }

  // 2) Tenta extrair de despedida comum no corpo: "Abraço,\nFranklin" ou "Att,\nMaria"
  const sigMatch = String(bodyText).match(/(?:att\.?|atenciosamente|abra[çc]o|obrigad[oa]|abs)[,!\s]*\n+\s*([A-ZÀ-Ý][a-zà-ÿ]{2,20}(?:\s+[A-ZÀ-Ý][a-zà-ÿ]{2,20})?)/i);
  if (sigMatch) {
    return sigMatch[1].trim();
  }

  return null;
}

/**
 * Classifica o perfil comportamental ("leitura mentalista") e estágio da resposta do lead.
 */
function analyzeReplyPsychology(replyText = '') {
  const txt = String(replyText).toLowerCase();

  if (/errad[oa]|equivocad[oa]|n[aã]o procede|j[aá] temos|n[aã]o precisamos/i.test(txt)) {
    return {
      profile: 'cetico_corretivo',
      stage: 'replied_objection',
      strategy: 'Desarmamento + Empatia + Curiosidade sem ego (agradece o toque, não discute e pergunta o nome/contexto real).'
    };
  }

  if (/pre[çc]o|valor|quanto custa|or[çc]amento|proposta|planos/i.test(txt)) {
    return {
      profile: 'direto_analitico',
      stage: 'replied_positive',
      strategy: 'Espelhamento objetivo + Ancoragem (responde sem enrolar, pede 2 dados de escopo para dar valor exato).'
    };
  }

  if (/manda|envie|pode enviar|sim|tenho interesse|vamos conversar|reuni[aã]o|call|whatsapp|portf[oó]lio/i.test(txt)) {
    return {
      profile: 'curioso_aberto',
      stage: 'replied_positive',
      strategy: 'Micro-compromisso + Entrega de prova (envia Behance + propõe 2 horários curtos ou WhatsApp).'
    };
  }

  if (/agora n[aã]o|sem verba|depois|m[eê]s que vem|ano que vem|retorne/i.test(txt)) {
    return {
      profile: 'ocupado_adiando',
      stage: 'follow_up_later',
      strategy: 'Pressão zero + Agendamento de retorno futuro mantendo porta aberta.'
    };
  }

  return {
    profile: 'neutro_exploratorio',
    stage: 'replied',
    strategy: 'Rapport leve + Descobrir nome de quem atendeu e necessidade principal.'
  };
}

/**
 * Gera sugestão de resposta calibrada com memória do cliente e obrigatoriedade de capturar o nome.
 */
function buildAdaptiveReplyDraft({ replyText, fromHeader, clientMemory }) {
  const detectedName = clientMemory?.contact_name || extractContactName(fromHeader, replyText);
  const analysis = analyzeReplyPsychology(replyText);
  const company = clientMemory?.company || 'vocês';

  const greeting = detectedName
    ? `Olá, ${detectedName.split(' ')[0]}! Tudo bem?`
    : `Olá! Tudo bem?`;

  const askNameLine = detectedName
    ? ''
    : '\n\n(A propósito, com quem estou falando por aí para eu já salvar seu nome certinho?)';

  let core = '';
  if (analysis.profile === 'cetico_corretivo') {
    core = `Muito obrigado pelo retorno sincero e pelo toque! Realmente ajustamos aqui nosso processo de apresentação porque algumas leituras automáticas acabam não refletindo o que vocês já rodam internamente.\n\nDe toda forma, fico à disposição caso em algum momento a ${company} precise reforçar alguma frente de tráfego pago, edição de vídeo (${PORTFOLIO_URL}), automações ou CRM próprio.${askNameLine}`;
  } else if (analysis.profile === 'direto_analitico') {
    core = `Obrigado pelo retorno rápido!\n\nComo trabalhamos sob medida (desde edição de vídeo e tráfego pago até automações com n8n/ManyChat e CRM próprio), o investimento varia conforme o que vocês querem priorizar agora.\n\nPara eu não te passar um número genérico: hoje o foco principal de vocês na ${company} seria mais geração de leads/tráfego, automação de atendimento ou estruturação de site/CRM?${askNameLine}`;
  } else if (analysis.profile === 'curioso_aberto') {
    core = `Que bom falar com você! Nosso portfólio com projetos e edições de vídeo está em ${PORTFOLIO_URL}.\n\nSe preferir, podemos fazer uma conversa rápida de 10 minutos ou seguir direto pelo WhatsApp (${WHATSAPP_DISPLAY}) para eu entender o momento da ${company} e te mostrar o que faz mais sentido.${askNameLine}`;
  } else if (analysis.profile === 'ocupado_adiando') {
    core = `Perfeito, entendo totalmente a correria! Sem pressão nenhuma — vou deixar anotado para retomarmos contato mais para frente.\n\nSe precisar antes disso de qualquer apoio em tráfego, vídeo (${PORTFOLIO_URL}), automações ou CRM, meu WhatsApp é ${WHATSAPP_DISPLAY}.${askNameLine}`;
  } else {
    core = `Obrigado pelo retorno! Fico à disposição para entender o momento da ${company} e ver se alguma das nossas frentes (tráfego pago, edição de vídeo em ${PORTFOLIO_URL}, criação de sites, automações ou CRM próprio) pode somar com vocês agora.${askNameLine}`;
  }

  return {
    detectedName,
    analysis,
    draftBody: `${greeting}\n\n${core}\n\nAbraço,\nNicolas Ackley | Trax Company\nWhatsApp: ${WHATSAPP_DISPLAY}`
  };
}

module.exports = {
  VARIANTS,
  extractContactName,
  analyzeReplyPsychology,
  buildAdaptiveReplyDraft
};
