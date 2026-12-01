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
  'compliance', 'privacy', 'security', 'feedback', 'general'
];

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

// === MX RECORD LOOKUP ===
async function checkMxRecords(domain) {
  try {
    const records = await resolveMx(domain);
    if (!records || records.length === 0) {
      return { valid: false, error: 'No MX records found', records: [] };
    }

    // Sort by priority (lower = higher priority)
    const sorted = records.sort((a, b) => a.priority - b.priority);

    return {
      valid: true,
      records: sorted.map(r => ({ exchange: r.exchange, priority: r.priority })),
      primary_mx: sorted[0].exchange
    };
  } catch (err) {
    if (err.code === 'ENODATA' || err.code === 'ENOTFOUND') {
      return { valid: false, error: `Domain has no mail servers (${err.code})`, records: [] };
    }
    return { valid: false, error: `DNS lookup failed: ${err.message}`, records: [] };
  }
}

// === SMTP VERIFICATION (non-intrusive) ===
async function smtpVerify(email, mxHost, timeout = 10000) {
  return new Promise((resolve) => {
    let resolved = false;
    const result = { verified: false, smtp_response: null, method: 'smtp' };

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        result.error = 'SMTP timeout';
        resolve(result);
      }
    }, timeout);

    const socket = net.createConnection(25, mxHost);

    let phase = 'connect';
    let responseBuffer = '';

    socket.setEncoding('utf8');
    socket.setTimeout(timeout);

    socket.on('connect', () => {
      // Wait for server greeting
    });

    socket.on('data', (data) => {
      responseBuffer += data;

      // Check if we have a complete response (ends with \r\n and code)
      const lines = responseBuffer.split('\r\n');
      const lastCompleteLine = lines.filter(l => l.length > 0).pop();

      if (!lastCompleteLine || !/^\d{3}[ -]/.test(lastCompleteLine)) return;

      const code = parseInt(lastCompleteLine.substring(0, 3));

      if (phase === 'connect' && code === 220) {
        // Server greeting received, send EHLO
        phase = 'ehlo';
        socket.write('EHLO validator.local\r\n');
        responseBuffer = '';
      } else if (phase === 'ehlo' && (code === 250 || code === 220)) {
        // EHLO accepted, send MAIL FROM
        phase = 'mail_from';
        socket.write('MAIL FROM:<validator@validator.local>\r\n');
        responseBuffer = '';
      } else if (phase === 'mail_from' && code === 250) {
        // MAIL FROM accepted, send RCPT TO
        phase = 'rcpt_to';
        socket.write(`RCPT TO:<${email}>\r\n`);
        responseBuffer = '';
      } else if (phase === 'rcpt_to') {
        // RCPT TO response tells us if email exists
        phase = 'done';
        result.smtp_response = `${code} ${lastCompleteLine}`;

        if (code === 250) {
          result.verified = true;
          result.message = 'Email accepted by server';
        } else if (code === 550 || code === 551 || code === 552 || code === 553) {
          result.verified = false;
          result.message = 'Email rejected by server (mailbox not found)';
        } else if (code === 452) {
          result.verified = null; // Greylisting / temporary
          result.message = 'Server returned temporary error (greylisting)';
        } else {
          result.verified = null;
          result.message = `Unexpected response code: ${code}`;
        }

        socket.write('QUIT\r\n');
        clearTimeout(timer);
        if (!resolved) {
          resolved = true;
          resolve(result);
        }
      }
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      if (!resolved) {
        resolved = true;
        result.error = `SMTP connection error: ${err.message}`;
        resolve(result);
      }
    });

    socket.on('timeout', () => {
      socket.destroy();
      clearTimeout(timer);
      if (!resolved) {
        resolved = true;
        result.error = 'SMTP connection timeout';
        resolve(result);
      }
    });

    socket.on('close', () => {
      clearTimeout(timer);
      if (!resolved) {
        resolved = true;
        resolve(result);
      }
    });
  });
}

// === CATCH-ALL DETECTION ===
async function detectCatchAll(domain, mxHost) {
  // Send to a random nonexistent address to see if domain accepts everything
  const randomAddr = `nonexistent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@${domain}`;
  const result = await smtpVerify(randomAddr, mxHost, 8000);

  // If random address is accepted, domain is catch-all
  return result.verified === true;
}

// === MAIN VALIDATION FUNCTION ===
async function validateEmail(email, options = {}) {
  const startTime = Date.now();
  const {
    checkSmtp = true,
    checkCatchAll = false,
    smtpTimeout = 10000
  } = options;

  const report = {
    email: email,
    timestamp: new Date().toISOString(),
    validation_time_ms: 0,
    steps: {}
  };

  // Step 1: Syntax
  const syntax = validateSyntax(email);
  report.steps.syntax = syntax;

  if (!syntax.valid) {
    report.valid = false;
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
    report.score = 5;
    report.reason = 'Disposable email domain';
    report.warning = 'This is a temporary/disposable email service';
    report.validation_time_ms = Date.now() - startTime;
    return report;
  }

  // Step 3: Role-based check
  const roleBased = isRoleBased(local);
  report.steps.role_based = { is_role_based: roleBased, prefix: local };

  // Step 4: MX Records
  const mx = await checkMxRecords(domain);
  report.steps.mx = mx;

  if (!mx.valid) {
    report.valid = false;
    report.score = 10;
    report.reason = mx.error;
    report.validation_time_ms = Date.now() - startTime;
    return report;
  }

  // Step 5: SMTP Verification (optional but recommended)
  if (checkSmtp && mx.primary_mx) {
    const smtp = await smtpVerify(normalized, mx.primary_mx, smtpTimeout);
    report.steps.smtp = smtp;

    // Step 6: Catch-all detection (only if SMTP says valid)
    if (checkCatchAll && smtp.verified === true) {
      const catchAll = await detectCatchAll(domain, mx.primary_mx);
      report.steps.catch_all = { is_catch_all: catchAll };
    }

    // Calculate score
    let score = 50; // Base score for having valid MX

    if (smtp.verified === true) {
      score = roleBased ? 75 : 95;
      report.valid = true;
      report.reason = 'Email verified via SMTP';
    } else if (smtp.verified === null) {
      score = 60;
      report.valid = true;
      report.reason = 'SMTP inconclusive (server may use greylisting)';
      report.warning = smtp.message;
    } else if (smtp.verified === false) {
      score = 15;
      report.valid = false;
      report.reason = 'Email rejected by mail server';
    } else {
      score = 40;
      report.valid = true;
      report.reason = 'MX valid but SMTP verification failed';
      report.warning = smtp.error || 'Could not complete SMTP check';
    }

    if (roleBased) {
      score = Math.min(score, 75);
      report.warning = (report.warning || '') + ' Role-based email (generic, not personal)';
    }

    if (report.steps.catch_all?.is_catch_all) {
      score = Math.min(score, 70);
      report.warning = (report.warning || '') + ' Domain accepts all addresses (catch-all)';
    }

    report.score = score;
  } else {
    // No SMTP check — score based on MX only
    report.valid = true;
    report.score = roleBased ? 45 : 60;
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