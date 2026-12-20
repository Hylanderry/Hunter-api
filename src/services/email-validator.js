/**
 * Email Validator Service - Zero External APIs
 * Validates emails using: Syntax → MX DNS → SMTP → Disposable Check → Role Detection
 * 100% local, no keys, no logins, no third-party services
 */
const dns = require('dns');
const net = require('net');
const { promisify } = require('util');

const resolveMx = promisify(dns.resolveMx);
const resolveNs = promisify(dns.resolveNs);
const resolveTxt = promisify(dns.resolveTxt);
const resolve4 = promisify(dns.resolve4);
const resolve6 = promisify(dns.resolve6);

// === DISPOSABLE EMAIL DOMAINS (local blacklist) ===
const DISPOSABLE_DOMAINS = new Set([
  'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'guerrillamail.net',
  'mailinator.com', 'yopmail.com', 'sharklasers.com', 'guerrillamailblock.com',
  'grr.la', 'dispostable.com', 'trashmail.com', 'trashmail.me', 'trashmail.net',
  '10minutemail.com', 'temp-mail.org', 'fakeinbox.com', 'mailnesia.com',
  'maildrop.cc', 'discard.email', 'mailcatch.com', 'tempail.com',
  'tempr.email', 'tempmailo.com', 'burnermail.io', 'getnada.com',
  'mohmal.com', 'emailondeck.com', 'crazymailing.com', 'tmail.ws',
  'tmpmail.net', 'tmpmail.org', 'bupmail.com', 'hamham.uk',
  'mailsac.com', 'harakirimail.com', 'tutuapp.bid', 'uuf.me',
  'kickmark.com', 'yiustr.com', 'ag.us.to', 'agedmail.com',
  'allmail.net', 'bestmail.us', 'bluebottle.com', 'cmail.net',
  'cuvox.de', 'dayrep.com', 'devnullmail.com', 'dispomail.eu',
  'disposableemailaddresses.emailmiser.com', 'disposeamail.com',
  'dodgeit.com', 'dodgit.com', 'dontreg.com', 'dontsendmespam.de',
  'drdrb.net', 'e4ward.com', 'emailigo.de', 'emailinfive.com',
  'emailmiser.com', 'emailtemporario.com.br', 'emailto.de',
  'emailwarden.com', 'emailx.at.hm', 'emailxfer.com', 'emz.net',
  'enterto.com', 'ephemail.net', 'est.une.victime.ninja',
  'evopo.com', 'explodemail.com', 'fakeinbox.com', 'fastacura.com',
  'filzmail.com', 'fizmail.com', 'fr33mail.info', 'frapmail.com',
  'front14.org', 'fux0ringduh.com', 'garliclife.com', 'get1mail.com',
  'get2mail.fr', 'getairmail.com', 'getmails.eu', 'getonemail.com',
  'getonemail.net', 'ghosttexter.de', 'girlsundertheinfluence.com',
  'gishpuppy.com', 'gowikibooks.com', 'gowikicampus.com',
  'gowikicars.com', 'gowikifilms.com', 'gowikigames.com',
  'gowikimusic.com', 'gowikinetwork.com', 'gowikitravel.com',
  'gowikitv.com', 'great-host.in', 'greensloth.com', 'gsrv.co.uk',
  'guerillamail.biz', 'guerillamail.com', 'guerillamail.net',
  'guerillamail.org', 'h.mintemail.com', 'h8s.org', 'haltospam.com',
  'hatespam.org', 'hochsitze.com', 'hotpop.com', 'hulapla.de',
  'ieatspam.eu', 'ieatspam.info', 'ihateyoualot.info',
  'imails.info', 'inboxclean.com', 'inboxclean.org', 'incognitomail.org',
  'ipoo.org', 'irish2me.com', 'iwi.net', 'jetable.com', 'jetable.fr.nf',
  'jetable.net', 'jetable.org', 'jnxjn.com', 'junk1e.com',
  'kasmail.com', 'kaspop.com', 'keepmymail.com', 'killmail.net',
  'kir.ch.tc', 'klassmaster.com', 'klassmaster.net', 'klzlk.com',
  'koszmail.pl', 'kurzepost.de', 'lhsdv.com', 'lifebyfood.com',
  'link2mail.net', 'litedrop.com', 'lol.ovpn.to', 'lookugly.com',
  'lopl.co.cc', 'lortemail.dk', 'lr78.com', 'm4ilweb.info',
  'maboard.com', 'mail-filter.com', 'mail-temporaire.fr',
  'mail.by', 'mail.mezimages.net', 'mail2rss.org', 'mail333.com',
  'mail4trash.com', 'mailbidon.com', 'mailblocks.com', 'mailbucket.org',
  'mailcat.biz', 'mailcatch.com', 'maileater.com', 'mailed.ro',
  'mailexpire.com', 'mailfa.tk', 'mailforspam.com', 'mailfreeonline.com',
  'mailin8r.com', 'mailinater.com', 'mailinator2.com', 'mailincubator.com',
  'mailme.ir', 'mailme.lv', 'mailmetrash.com', 'mailmoat.com',
  'mailnator.com', 'mailnull.com', 'mailshell.com', 'mailsiphon.com',
  'mailslite.com', 'mailtrash.net', 'mailueberfall.de', 'mailzi.ru',
  'makemetheking.com', 'malahov.de', 'malayalamdtp.com',
  'manifestgenerator.com', 'manybrain.com', 'mbx.cc', 'mega.zik.dj',
  'meinspamschutz.de', 'meltmail.com', 'messagebeamer.de',
  'mierdamail.com', 'mintemail.com', 'mjukglass.nu', 'mobi.web.id',
  'moburl.com', 'moncourrier.fr.nf', 'monemail.fr.nf',
  'monmail.fr.nf', 'msa.minsmail.com', 'mt2009.com', 'mx0.wwwnew.eu',
  'mycard.net.ua', 'mycleaninbox.net', 'mymail-in.net',
  'myspaceinc.com', 'myspaceinc.net', 'myspaceinc.org',
  'myspacepimpedup.com', 'myspamless.com', 'neomailbox.com',
  'nepwk.com', 'nervmich.net', 'nervtmich.net', 'netmails.com',
  'netmails.net', 'netzidiot.de', 'neverbox.com', 'nice-4u.com',
  'nmail.cf', 'nobulk.com', 'noclickemail.com', 'nogmailspam.info',
  'nomail.xl.cx', 'nomail2me.com', 'nomorespamemails.com',
  'nospam.ze.tc', 'nospam4.us', 'nospamfor.us', 'nowmymail.com',
  'nurfuerspam.de', 'nus.edu.sg', 'nwldx.com', 'objectmail.com',
  'obobbo.com', 'oneoffemail.com', 'onewaymail.com', 'online.ms',
  'oopi.org', 'ordinaryamerican.net', 'otherinbox.com',
  'ourklips.com', 'outlawspam.com', 'ovpn.to', 'owlpic.com',
  'pancakemail.com', 'pimpedupmyspace.com', 'pjjkp.com',
  'plexolan.de', 'politikerclub.de', 'poofy.org', 'pookmail.com',
  'privacy.net', 'proxymail.eu', 'prtnx.com', 'punkass.com',
  'put2.net', 'putthisinyourspamdatabase.com', 'quickinbox.com',
  'rcpt.at', 'recode.me', 'regbypass.com', 'rejectmail.com',
  'rklips.com', 'rmqkr.net', 'royal.net', 'rppkn.com', 'rtrtr.com',
  's0ny.net', 'safe-mail.net', 'safersignup.de', 'safetymail.info',
  'safetypost.de', 'sandelf.de', 'saynotospams.com', 'schafmail.de',
  'schrott-email.de', 'secretemail.de', 'secure-mail.biz',
  'sendspamhere.com', 'senseless-entertainment.com', 'sharklasers.com',
  'shieldedmail.com', 'shiftmail.com', 'shitmail.me', 'shitmail.org',
  'shitware.nl', 'shmeriously.com', 'shortmail.net', 'sibmail.com',
  'sinnlos-mail.de', 'skeefmail.com', 'slaskpost.se', 'slipry.net',
  'smashmail.de', 'smellfear.com', 'snakemail.com', 'sneakemail.com',
  'sofimail.com', 'sogetthis.com', 'soodonims.com', 'spam.la',
  'spam.su', 'spam4.me', 'spamavert.com', 'spambob.com',
  'spambob.net', 'spambob.org', 'spambog.com', 'spambog.de',
  'spambog.net', 'spambog.ru', 'spambooger.com', 'spambox.info',
  'spambox.us', 'spamcannon.com', 'spamcannon.net', 'spamcero.com',
  'spamcon.org', 'spamcorptastic.com', 'spamcowboy.com',
  'spamcowboy.net', 'spamcowboy.org', 'spamday.com', 'spamex.com',
  'spamfree.eu', 'spamfree24.com', 'spamfree24.de', 'spamfree24.eu',
  'spamfree24.info', 'spamfree24.net', 'spamfree24.org',
  'spamgourmet.com', 'spamgourmet.net', 'spamgourmet.org',
  'spamherelots.com', 'spamhereplease.com', 'spamhole.com',
  'spamify.com', 'spaminator.de', 'spamkill.info', 'spaml.de',
  'spaml.com', 'spammotel.com', 'spamobox.com', 'spamoff.de',
  'spamslicer.com', 'spamspot.com', 'spamstack.net', 'spamthis.co.uk',
  'spamthisplease.com', 'spamtrail.com', 'speed.1s.fr',
  'sperma.cf', 'spikio.com', 'spoofmail.de', 'stuffmail.de',
  'super-auswahl.de', 'supergreatmail.com', 'supermailer.jp',
  'superrito.com', 'superstachel.de', 'suremail.info',
  'talkinator.com', 'teewars.org', 'teleworm.com', 'teleworm.us',
  'temp-mail.com', 'temp-mail.org', 'tempalias.com', 'tempe-mail.com',
  'tempemail.biz', 'tempemail.co.za', 'tempemail.com', 'tempemail.net',
  'tempinbox.co.uk', 'tempinbox.com', 'tempmail.eu', 'tempmail.it',
  'tempmail2.com', 'tempmaildemo.com', 'tempmailer.com',
  'tempmailer.de', 'tempomail.fr', 'temporarily.de',
  'temporarioemail.com.br', 'temporaryemail.net',
  'temporaryemail.us', 'temporaryforwarding.com',
  'temporaryinbox.com', 'temporarymailaddress.com', 'tempthe.net',
  'thankyou2010.com', 'thanksnospam.info', 'thc.st', 'thecloudindex.com',
  'thisisnotmyrealemail.com', 'thismail.net', 'throwawayemailaddress.com',
  'tilien.com', 'tittbit.in', 'tizi.com', 'tmail.com', 'tmailinator.com',
  'toiea.com', 'toomail.biz', 'topranklist.de', 'tormail.org',
  'tradermail.info', 'trash-amil.com', 'trash-mail.at', 'trash-mail.com',
  'trash-mail.de', 'trash2009.com', 'trashemail.de', 'trashmail.at',
  'trashmail.com', 'trashmail.de', 'trashmail.me', 'trashmail.net',
  'trashmail.org', 'trashmail.ws', 'trashmailer.com', 'trashymail.com',
  'trashymail.net', 'trillianpro.com', 'trimix.cn', 'turual.com',
  'twinmail.de', 'tyldd.com', 'uggsrock.com', 'umail.net',
  'upliftnow.com', 'uplipht.com', 'uroid.com', 'us.af',
  'venompen.com', 'veryrealemail.com', 'viditag.com', 'viewcastmedia.com',
  'viewcastmedia.net', 'viewcastmedia.org', 'viralplays.com',
  'vomoto.com', 'vpn.st', 'vsimcard.com', 'vubby.com',
  'w3internet.co.uk', 'walala.org', 'walkmail.net', 'wallm.com',
  'webemail.me', 'webm4il.info', 'weg-werf-email.de', 'wegwerfadresse.de',
  'wegwerfemail.com', 'wegwerfemail.de', 'wegwerfmail.de',
  'wegwerfmail.info', 'wegwerfmail.net', 'wegwerfmail.org',
  'wetmail.net', 'wh4f.org', 'whatiaas.com', 'whatpaas.com',
  'whatsaas.com', 'whopy.com', 'wilemail.com', 'willhackforfood.biz',
  'willselfdestruct.com', 'winemaven.info', 'wmail.cf', 'wolfsmail.tk',
  'wuzup.net', 'wuzupmail.net', 'wwwnew.eu', 'xagloo.com',
  'xemaps.com', 'xents.com', 'xmaily.com', 'xoxy.net',
  'yapped.net', 'yeah.net', 'yep.it', 'yogamaven.com',
  'yomail.info', 'yopmail.com', 'yopmail.fr', 'yopmail.net',
  'ypmail.webarnak.fr.eu.org', 'yuurok.com', 'zehnminutenmail.de',
  'zetmail.com', 'zippymail.info', 'zoaxe.com', 'zoemail.org',
  'zoemail.net', 'zoemail.com', 'zomg.info'
]);

// === ROLE-BASED EMAIL PREFIXES ===
const ROLE_PREFIXES = [
  'info', 'admin', 'support', 'sales', 'contact', 'help',
  'office', 'billing', 'service', 'webmaster', 'postmaster',
  'abuse', 'noreply', 'no-reply', 'marketing', 'team',
  'hello', 'mail', 'enquiries', 'reception', 'management',
  'hr', 'careers', 'jobs', 'press', 'media', 'legal',
  'compliance', 'privacy', 'security', 'feedback', 'general',
  // Portuguese B2B prefixes
  'contato', 'comercial', 'atendimento', 'financeiro', 'sac',
  'orcamento', 'contabilidade', 'rh', 'dp', 'fiscal',
  'vendas', 'suporte', 'administrativo', 'diretoria', 'faleconosco'
];

// Simple in-memory caches (TTL 30 min) to avoid hammering MX servers for the same domain
const CACHE_TTL_MS = 30 * 60 * 1000;
const mxCache = new Map();
const catchAllCache = new Map();
const authDnsCache = new Map();
let port25ProbeCache = { ts: 0, available: null };

// Detect once every 30 min whether outbound TCP port 25 is open in this environment
async function isPort25Available(timeoutMs = 2500) {
  if (process.env.SMTP_PROBE_ENABLED === 'false') return false;
  if (port25ProbeCache.available !== null && (Date.now() - port25ProbeCache.ts) < CACHE_TTL_MS) {
    return port25ProbeCache.available;
  }
  const available = await new Promise((resolve) => {
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { sock.destroy(); } catch (_) {}
      resolve(val);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    const sock = net.createConnection(25, 'gmail-smtp-in.l.google.com');
    sock.once('connect', () => finish(true));
    sock.once('error', () => finish(false));
  });
  port25ProbeCache = { ts: Date.now(), available };
  return available;
}

// === SYNTAX VALIDATION ===
function validateSyntax(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Email is empty or not a string' };
  }

  const trimmed = email.trim().toLowerCase();

  // RFC 5322 simplified regex
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

  if (!regex.test(trimmed)) {
    return { valid: false, error: 'Invalid email syntax' };
  }

  if (trimmed.length > 254) {
    return { valid: false, error: 'Email too long (max 254 chars)' };
  }

  const [local, domain] = trimmed.split('@');

  if (local.length > 64) {
    return { valid: false, error: 'Local part too long (max 64 chars)' };
  }

  if (domain.length > 253) {
    return { valid: false, error: 'Domain too long' };
  }

  return { valid: true, normalized: trimmed, local, domain };
}

// === DISPOSABLE DOMAIN CHECK ===
function isDisposable(domain) {
  return DISPOSABLE_DOMAINS.has(domain.toLowerCase());
}

// === ROLE-BASED CHECK ===
function isRoleBased(local) {
  return ROLE_PREFIXES.includes(local.toLowerCase());
}

// === MX RECORD LOOKUP (including Null-MX & MX A/AAAA resolution check) ===
async function checkMxRecords(domain) {
  const key = domain.toLowerCase();
  const cached = mxCache.get(key);
  if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS) {
    return cached.value;
  }

  try {
    const records = await resolveMx(domain);
    if (!records || records.length === 0) {
      const res = { valid: false, error: 'No MX records found', records: [] };
      mxCache.set(key, { ts: Date.now(), value: res });
      return res;
    }

    // RFC 7505 Null MX check (domain explicitly declares it accepts no mail)
    const validRecords = records.filter(r => r.exchange && r.exchange.trim() !== '.' && r.exchange.trim() !== '');
    if (validRecords.length === 0) {
      const res = { valid: false, error: 'Null MX record (domain does not accept email)', records: [] };
      mxCache.set(key, { ts: Date.now(), value: res });
      return res;
    }

    // Sort by priority (lower = higher priority)
    const sorted = validRecords.sort((a, b) => a.priority - b.priority);
    const primaryMx = sorted[0].exchange.replace(/\.$/, '');

    // Verify at least one MX host actually resolves to an IP (catches broken/ghost MX configs)
    let mxResolves = false;
    for (const r of sorted.slice(0, 2)) {
      const host = r.exchange.replace(/\.$/, '');
      try {
        const ips = await resolve4(host).catch(() => []);
        if (ips && ips.length > 0) { mxResolves = true; break; }
        const ips6 = await resolve6(host).catch(() => []);
        if (ips6 && ips6.length > 0) { mxResolves = true; break; }
      } catch (_) {}
    }

    if (!mxResolves) {
      const res = {
        valid: false,
        error: `MX host (${primaryMx}) does not resolve to any IP (misconfigured mail server)`,
        records: sorted.map(r => ({ exchange: r.exchange, priority: r.priority })),
        primary_mx: primaryMx
      };
      mxCache.set(key, { ts: Date.now(), value: res });
      return res;
    }

    const res = {
      valid: true,
      records: sorted.map(r => ({ exchange: r.exchange.replace(/\.$/, ''), priority: r.priority })),
      primary_mx: primaryMx
    };
    mxCache.set(key, { ts: Date.now(), value: res });
    return res;
  } catch (err) {
    if (err.code === 'ENODATA' || err.code === 'ENOTFOUND') {
      const res = { valid: false, error: `Domain has no mail servers (${err.code})`, records: [] };
      mxCache.set(key, { ts: Date.now(), value: res });
      return res;
    }
    return { valid: false, error: `DNS lookup failed: ${err.message}`, records: [] };
  }
}

// === SPF & DMARC DNS CHECK (verifies whether domain email is properly configured) ===
async function checkEmailAuthDns(domain) {
  const key = domain.toLowerCase();
  const cached = authDnsCache.get(key);
  if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS) {
    return cached.value;
  }

  let hasSpf = false;
  let spfRecord = null;
  let hasDmarc = false;
  let dmarcRecord = null;

  try {
    const txtRecords = await resolveTxt(key).catch(() => []);
    for (const chunks of txtRecords) {
      const joined = Array.isArray(chunks) ? chunks.join('') : String(chunks);
      if (/^v=spf1\b/i.test(joined.trim())) {
        hasSpf = true;
        spfRecord = joined.trim();
        break;
      }
    }
  } catch (_) {}

  try {
    const dmarcTxt = await resolveTxt(`_dmarc.${key}`).catch(() => []);
    for (const chunks of dmarcTxt) {
      const joined = Array.isArray(chunks) ? chunks.join('') : String(chunks);
      if (/^v=DMARC1\b/i.test(joined.trim())) {
        hasDmarc = true;
        dmarcRecord = joined.trim();
        break;
      }
    }
  } catch (_) {}

  const res = {
    has_spf: hasSpf,
    has_dmarc: hasDmarc,
    configured: hasSpf || hasDmarc,
    spf_record: spfRecord,
    dmarc_record: dmarcRecord
  };
  authDnsCache.set(key, { ts: Date.now(), value: res });
  return res;
}

// === SMTP VERIFICATION (non-intrusive) ===
async function smtpVerify(email, mxHost, timeout = 10000, options = {}) {
  const {
    heloHost = 'mail-check.traxcompany.com.br',
    mailFrom = 'verify@traxcompany.com.br'
  } = options;

  return new Promise((resolve) => {
    let resolved = false;
    const result = { verified: null, smtp_response: null, method: 'smtp', mx_host: mxHost };

    const finish = (patch = {}) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      Object.assign(result, patch);
      try { socket.destroy(); } catch (_) {}
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({ verified: null, error: 'SMTP timeout' });
    }, timeout);

    const socket = net.createConnection(25, mxHost);

    let phase = 'connect';
    let responseBuffer = '';
    let usedNullFrom = false;

    socket.setEncoding('utf8');
    socket.setTimeout(timeout);

    socket.on('connect', () => {
      // Wait for server greeting
    });

    socket.on('data', (data) => {
      responseBuffer += data;

      // Wait until the final line of a possibly multi-line SMTP reply (code followed by space)
      const lines = responseBuffer.split(/\r?\n/).filter(l => l.length > 0);
      if (lines.length === 0) return;
      const lastCompleteLine = lines[lines.length - 1];

      if (!/^\d{3} /.test(lastCompleteLine)) return;

      const code = parseInt(lastCompleteLine.substring(0, 3), 10);
      responseBuffer = '';

      if (phase === 'connect' && code === 220) {
        phase = 'ehlo';
        socket.write(`EHLO ${heloHost}\r\n`);
      } else if (phase === 'ehlo' && (code === 250 || code === 220)) {
        phase = 'mail_from';
        socket.write(`MAIL FROM:<${mailFrom}>\r\n`);
      } else if (phase === 'mail_from' && code === 250) {
        phase = 'rcpt_to';
        socket.write(`RCPT TO:<${email}>\r\n`);
      } else if (phase === 'mail_from' && !usedNullFrom && (code >= 400)) {
        // Fallback to RFC 5321 null reverse-path if server rejects specific MAIL FROM
        usedNullFrom = true;
        socket.write('MAIL FROM:<>\r\n');
      } else if (phase === 'rcpt_to') {
        phase = 'done';
        const patch = { smtp_response: `${code} ${lastCompleteLine}` };

        if (code === 250 || code === 251) {
          patch.verified = true;
          patch.message = 'Email accepted by server';
        } else if (code === 550 || code === 551 || code === 552 || code === 553 || code === 554) {
          patch.verified = false;
          patch.message = 'Email rejected by server (mailbox not found)';
        } else if (code === 450 || code === 451 || code === 452) {
          patch.verified = null;
          patch.message = 'Server returned temporary error (greylisting)';
        } else {
          patch.verified = null;
          patch.message = `Unexpected response code: ${code}`;
        }

        try { socket.write('QUIT\r\n'); } catch (_) {}
        finish(patch);
      } else if (code >= 400) {
        finish({
          verified: null,
          smtp_response: `${code} ${lastCompleteLine}`,
          error: `SMTP rejected during ${phase}: ${lastCompleteLine}`
        });
      }
    });

    socket.on('error', (err) => {
      finish({ verified: null, error: `SMTP connection error: ${err.message}` });
    });

    socket.on('timeout', () => {
      finish({ verified: null, error: 'SMTP connection timeout' });
    });

    socket.on('close', () => {
      finish();
    });
  });
}

// === CATCH-ALL DETECTION (cached per domain, distinguishes false vs inconclusive) ===
async function detectCatchAll(domain, mxHost) {
  const key = domain.toLowerCase();
  const cached = catchAllCache.get(key);
  if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS) {
    return cached.value;
  }

  const randomAddr = `nonexistent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@${domain}`;
  const result = await smtpVerify(randomAddr, mxHost, 8000);
  const val = result.verified === true
    ? { is_catch_all: true, tested: true }
    : result.verified === false
      ? { is_catch_all: false, tested: true }
      : { is_catch_all: null, tested: false, reason: result.error || result.message };
  catchAllCache.set(key, { ts: Date.now(), value: val });
  return val;
}

// === MAIN VALIDATION FUNCTION ===
async function validateEmail(email, options = {}) {
  const startTime = Date.now();
  const {
    checkSmtp = true,
    checkCatchAll = true,
    checkAuthDns = true,
    strict = false,
    allowCatchAll = !strict,
    allowUnknown = !strict,
    smtpTimeout = 10000
  } = options;

  const report = {
    email: email,
    timestamp: new Date().toISOString(),
    validation_time_ms: 0,
    deliverability: 'unknown',
    steps: {}
  };

  // Step 1: Syntax
  const syntax = validateSyntax(email);
  report.steps.syntax = syntax;

  if (!syntax.valid) {
    report.valid = false;
    report.deliverability = 'undeliverable';
    report.score = 0;
    report.reason = syntax.error;
    report.validation_time_ms = Date.now() - startTime;
    return report;
  }

  const { normalized, local, domain } = syntax;
  report.email = normalized;

  // Step 2: Disposable check
  const disposable = isDisposable(domain);
  report.steps.disposable = { is_disposable: disposable };

  if (disposable) {
    report.valid = false;
    report.deliverability = 'undeliverable';
    report.score = 5;
    report.reason = 'Disposable email domain';
    report.warning = 'This is a temporary/disposable email service';
    report.validation_time_ms = Date.now() - startTime;
    return report;
  }

  // Step 3: Role-based check
  const roleBased = isRoleBased(local);
  report.steps.role_based = { is_role_based: roleBased, prefix: local };

  // Step 4: MX Records + DNS Auth (SPF/DMARC) in parallel
  const [mx, authDns] = await Promise.all([
    checkMxRecords(domain),
    checkAuthDns ? checkEmailAuthDns(domain) : Promise.resolve(null)
  ]);
  report.steps.mx = mx;
  if (authDns) report.steps.dns_auth = authDns;

  if (!mx.valid) {
    report.valid = false;
    report.deliverability = 'undeliverable';
    report.score = 10;
    report.reason = mx.error;
    report.validation_time_ms = Date.now() - startTime;
    return report;
  }

  // Step 5: SMTP Verification with outbound port-25 awareness + fallback across top 2 MX hosts
  const port25Open = checkSmtp ? await isPort25Available() : false;

  if (checkSmtp && port25Open && mx.primary_mx) {
    const mxCandidates = (mx.records || []).slice(0, 2).map(r => r.exchange);
    if (mxCandidates.length === 0) mxCandidates.push(mx.primary_mx);

    let smtp = null;
    let usedMx = mx.primary_mx;
    for (const host of mxCandidates) {
      smtp = await smtpVerify(normalized, host, smtpTimeout);
      usedMx = host;
      if (smtp.verified !== null || !smtp.error) break;
    }
    report.steps.smtp = smtp;

    // Step 6: Catch-all detection (only if SMTP says accepted)
    if (checkCatchAll && smtp.verified === true) {
      const catchAll = await detectCatchAll(domain, usedMx);
      report.steps.catch_all = catchAll;
    }

    // Calculate score and deliverability classification
    let score = 50;

    if (smtp.verified === true) {
      if (report.steps.catch_all?.is_catch_all === true) {
        score = 60;
        report.valid = allowCatchAll;
        report.deliverability = 'catch_all_risky';
        report.reason = 'Domain is catch-all (accepts any address at SMTP handshake; real bounce possible)';
      } else if (report.steps.catch_all?.is_catch_all === null) {
        score = 72;
        report.valid = true;
        report.deliverability = 'deliverable_unverified_catchall';
        report.reason = 'Email accepted via SMTP (catch-all check inconclusive)';
      } else {
        score = roleBased ? 80 : 95;
        report.valid = true;
        report.deliverability = 'deliverable';
        report.reason = 'Email verified via SMTP (mailbox confirmed)';
      }
    } else if (smtp.verified === false) {
      score = 15;
      report.valid = false;
      report.deliverability = 'undeliverable';
      report.reason = 'Email rejected by mail server';
    } else {
      score = 40;
      report.valid = allowUnknown;
      report.deliverability = 'unknown';
      report.reason = smtp.message ? 'SMTP inconclusive (greylisting)' : 'MX valid but SMTP verification inconclusive';
      report.warning = smtp.message || smtp.error || 'Could not complete SMTP check';
    }

    if (authDns && !authDns.configured) {
      score = Math.max(15, score - 15);
      report.warning = (report.warning ? report.warning + ' | ' : '') + 'Domain has no SPF or DMARC record configured';
    }

    if (roleBased) {
      score = Math.min(score, 80);
      report.warning = (report.warning ? report.warning + ' | ' : '') + 'Role-based email (generic, not personal)';
    }

    report.score = score;
  } else if (checkSmtp && !port25Open) {
    // Outbound port 25 is blocked in this network; fall back cleanly to MX + SPF/DMARC verification
    report.steps.smtp = {
      verified: null,
      port_25_blocked: true,
      method: 'dns_fallback',
      message: 'Outbound port 25 blocked in current network; validated via MX IP resolution + SPF/DMARC'
    };
    const configured = Boolean(authDns?.configured);
    if (configured) {
      report.valid = true;
      report.deliverability = 'dns_verified';
      report.score = roleBased ? 65 : 75;
      report.reason = 'MX resolves + SPF/DMARC configured (SMTP skipped: port 25 blocked)';
    } else {
      report.valid = !strict;
      report.deliverability = 'unconfigured_risky';
      report.score = 35;
      report.reason = 'MX exists but domain has no SPF/DMARC configured (SMTP skipped: port 25 blocked)';
      report.warning = 'Domain lacks SPF and DMARC records';
    }
  } else {
    // No SMTP check requested — score based on MX + SPF/DMARC only
    report.valid = allowUnknown;
    report.deliverability = authDns?.configured ? 'dns_verified' : 'unknown';
    report.score = roleBased ? 45 : 60;
    if (authDns && !authDns.configured) report.score = Math.max(20, report.score - 15);
    report.reason = 'MX records valid (SMTP not checked)';
  }

  report.validation_time_ms = Date.now() - startTime;
  return report;
}

// === BATCH VALIDATION ===
async function validateBatch(emails, options = {}) {
  const { concurrency = 3, ...validateOpts } = options;
  const results = [];

  // Process in batches to avoid overwhelming DNS/mail servers
  for (let i = 0; i < emails.length; i += concurrency) {
    const batch = emails.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(email => validateEmail(email, validateOpts))
    );
    results.push(...batchResults);

    // Small delay between batches
    if (i + concurrency < emails.length) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  return {
    total: emails.length,
    valid: results.filter(r => r.valid).length,
    invalid: results.filter(r => !r.valid).length,
    results
  };
}

// === EXTRACT EMAILS FROM TEXT ===
function extractEmails(text) {
  if (!text || typeof text !== 'string') return [];

  const regex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = text.match(regex) || [];

  // Deduplicate and filter out obvious false positives
  const unique = [...new Set(matches.map(e => e.toLowerCase().trim()))];

  return unique.filter(email => {
    const syntax = validateSyntax(email);
    if (!syntax.valid) return false;

    // Filter out image/file extensions that look like emails
    const domain = syntax.domain;
    if (/\.(png|jpg|jpeg|gif|svg|webp|css|js|woff|ttf|ico)$/i.test(domain)) return false;

    // Filter out example domains
    if (domain.includes('example.com') || domain.includes('test.com')) return false;

    return true;
  });
}

module.exports = {
  validateEmail,
  validateBatch,
  extractEmails,
  validateSyntax,
  isDisposable,
  isRoleBased,
  checkMxRecords,
  DISPOSABLE_DOMAINS,
  ROLE_PREFIXES
};