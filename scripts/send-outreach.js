/**
 * Safe Rate-Limited Personalized Gmail Outreach Sender
 * Alternates between connected Gmail accounts (ackleynicolas@gmail.com, skorch000@gmail.com)
 * Enforces daily per-account caps, business-hours guard, random human jitter (4-7 min),
 * and persistent sent tracking in data/outreach_queue.json (never double-sends).
 *
 * Usage:
 *   node scripts/send-outreach.js                 # Dry-run preview (default)
 *   node scripts/send-outreach.js --send          # Send up to daily limit (with 4-7 min jitter)
 *   node scripts/send-outreach.js --send --limit=10 --per-account=12 --min-delay=240 --max-delay=420
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const QUEUE_FILE = path.join(__dirname, '../data/outreach_queue.json');
const ACCOUNTS = ['ackleynicolas@gmail.com', 'skorch000@gmail.com'];

function parseArgs(argv) {
  const opts = {
    send: argv.includes('--send'),
    forceHours: argv.includes('--force-hours'),
    perAccountCap: 15, // Safe Week-1/2 daily cap per free @gmail.com account
    totalLimit: 30,
    minDelaySec: 240,  // 4 min
    maxDelaySec: 420   // 7 min
  };

  for (const a of argv) {
    if (a.startsWith('--per-account=')) opts.perAccountCap = Math.min(35, Math.max(1, Number(a.split('=')[1])));
    if (a.startsWith('--limit=')) opts.totalLimit = Math.max(1, Number(a.split('=')[1]));
    if (a.startsWith('--min-delay=')) opts.minDelaySec = Math.max(30, Number(a.split('=')[1]));
    if (a.startsWith('--max-delay=')) opts.maxDelaySec = Math.max(opts.minDelaySec, Number(a.split('=')[1]));
  }
  return opts;
}

function isBusinessHoursBRT() {
  const now = new Date();
  const brtStr = now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour12: false });
  const hour = new Date(brtStr).getHours();
  return hour >= 8 && hour < 19;
}

function getTodayCountByAccount(queue) {
  const today = new Date().toISOString().slice(0, 10);
  const counts = {};
  for (const acc of ACCOUNTS) counts[acc] = 0;
  for (const item of queue) {
    if (item.status === 'sent' && item.sent_at && item.sent_at.startsWith(today) && item.sent_by) {
      counts[item.sent_by] = (counts[item.sent_by] || 0) + 1;
    }
  }
  return counts;
}

function sendViaGmailCli(account, to, subject, body) {
  const tmpFile = path.join(os.tmpdir(), `hunter_body_${Date.now()}.txt`);
  fs.writeFileSync(tmpFile, body, 'utf8');
  try {
    execFileSync(
      'gmail',
      ['mutate', 'send', '--to', to, '--subject', subject, '--body-file', tmpFile],
      {
        env: { ...process.env, AGY_ACCOUNT: account },
        stdio: 'pipe',
        encoding: 'utf8'
      }
    );
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(QUEUE_FILE)) {
    console.error('Fila não encontrada em:', QUEUE_FILE);
    process.exit(1);
  }

  const queue = JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
  const pending = queue.filter(q => q.status === 'pending' && q.email);
  const todayCounts = getTodayCountByAccount(queue);

  console.log(`\n📨 HUNTER OUTREACH SENDER (${opts.send ? 'MODO ENVIO REAL' : 'DRY-RUN PREVIEW'})`);
  console.log(`   Pendentes na fila: ${pending.length}`);
  console.log(`   Teto diário/conta: ${opts.perAccountCap} (hoje: ${JSON.stringify(todayCounts)})`);

  if (opts.send && !opts.forceHours && !isBusinessHoursBRT()) {
    console.log('\n⏸️  Fora do horário comercial (08:00–19:00 BRT). Use --force-hours se desejar enviar agora.');
    process.exit(0);
  }

  let sentInRun = 0;
  let accountCursor = 0;

  for (const item of queue) {
    if (sentInRun >= opts.totalLimit) break;
    if (item.status !== 'pending' || !item.email) continue;

    // Pick next account under daily cap
    let chosenAccount = null;
    for (let i = 0; i < ACCOUNTS.length; i++) {
      const candidate = ACCOUNTS[(accountCursor + i) % ACCOUNTS.length];
      if ((todayCounts[candidate] || 0) < opts.perAccountCap) {
        chosenAccount = candidate;
        accountCursor = (accountCursor + i + 1) % ACCOUNTS.length;
        break;
      }
    }

    if (!chosenAccount) {
      console.log('\n🛑 Teto diário atingido em todas as contas Gmail configuradas. Retome amanhã.');
      break;
    }

    if (!opts.send) {
      console.log(`\n[DRY-RUN] ${chosenAccount} -> ${item.email} (${item.company})`);
      console.log(`  Assunto: ${item.subject}`);
      sentInRun++;
      todayCounts[chosenAccount]++;
      continue;
    }

    try {
      console.log(`\n[${sentInRun + 1}] Enviando de ${chosenAccount} -> ${item.email} (${item.company})...`);
      sendViaGmailCli(chosenAccount, item.email, item.subject, item.body);
      item.status = 'sent';
      item.sent_by = chosenAccount;
      item.sent_at = new Date().toISOString();
      todayCounts[chosenAccount]++;
      sentInRun++;
      fs.writeFileSync(QUEUE_FILE, JSON.stringify(queue, null, 2), 'utf8');
      console.log('  ✅ Enviado com sucesso!');

      if (sentInRun < opts.totalLimit) {
        const waitSec = opts.minDelaySec + Math.floor(Math.random() * (opts.maxDelaySec - opts.minDelaySec + 1));
        console.log(`  ⏳ Aguardando ${waitSec}s (jitter anti-spam)...`);
        await new Promise(r => setTimeout(r, waitSec * 1000));
      }
    } catch (err) {
      console.error(`  ❌ Falha ao enviar para ${item.email}:`, err.message);
      item.status = 'failed';
      item.error = err.message;
      fs.writeFileSync(QUEUE_FILE, JSON.stringify(queue, null, 2), 'utf8');
    }
  }

  console.log(`\n✅ Finalizado. Total processado nesta execução: ${sentInRun}\n`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
