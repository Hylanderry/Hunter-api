/**
 * Middleware de Autenticação via Bearer Token
 * Suporta múltiplos tokens com diferentes níveis de acesso
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const TOKENS_FILE = path.join(__dirname, '../../data/api_tokens.json');

// Tokens padrão (gerados na primeira execução)
function getDefaultTokens() {
  return [
    {
      id: 'admin',
      token: generateToken(),
      name: 'Admin Master',
      role: 'admin',
      permissions: ['read', 'write', 'delete', 'config', 'export'],
      created_at: new Date().toISOString(),
      active: true
    },
    {
      id: 'openclaw',
      token: generateToken(),
      name: 'OpenClaw Agent',
      role: 'agent',
      permissions: ['read', 'write', 'export'],
      created_at: new Date().toISOString(),
      active: true
    },
    {
      id: 'readonly',
      token: generateToken(),
      name: 'Read Only',
      role: 'viewer',
      permissions: ['read'],
      created_at: new Date().toISOString(),
      active: true
    }
  ];
}

function generateToken() {
  return 'lp_' + crypto.randomBytes(32).toString('hex');
}

function loadTokens() {
  try {
    if (!fs.existsSync(TOKENS_FILE)) {
      const defaults = getDefaultTokens();
      saveTokens(defaults);
      console.log('🔑 Tokens gerados:', TOKENS_FILE);
      return defaults;
    }
    return JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
  } catch (err) {
    console.error('Erro ao carregar tokens:', err.message);
    return getDefaultTokens();
  }
}

function saveTokens(tokens) {
  fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 2), 'utf8');
}

function authenticate(req, res, next) {
  // Skip auth for health check and dashboard
  if (req.path === '/health' || req.path === '/' || req.path.startsWith('/dashboard')) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid Authorization header. Use: Bearer <token>',
      docs: 'GET /dashboard para ver tokens disponíveis'
    });
  }

  const token = authHeader.slice(7);
  const tokens = loadTokens();
  const validToken = tokens.find(t => t.token === token && t.active);

  if (!validToken) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid or inactive token'
    });
  }

  // Attach token info to request
  req.authToken = validToken;
  next();
}

function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.authToken) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const hasPermission = permissions.some(p => req.authToken.permissions.includes(p));
    if (!hasPermission) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: permissions,
        your_permissions: req.authToken.permissions
      });
    }

    next();
  };
}

module.exports = {
  authenticate,
  requirePermission,
  loadTokens,
  saveTokens,
  generateToken
};