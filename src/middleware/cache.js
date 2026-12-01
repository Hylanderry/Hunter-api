/**
 * Sistema de Cache em Memória com TTL
 * Otimizado para leituras frequentes de relatórios e dados estáticos
 */
class MemoryCache {
  constructor(defaultTTL = 300) {
    this.cache = new Map();
    this.defaultTTL = defaultTTL; // segundos
    this.stats = { hits: 0, misses: 0, sets: 0 };

    // Limpeza periódica de entradas expiradas
    setInterval(() => this.cleanup(), 60000);
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) {
      this.stats.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return entry.value;
  }

  set(key, value, ttlSeconds = null) {
    const ttl = ttlSeconds || this.defaultTTL;
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + (ttl * 1000),
      createdAt: Date.now()
    });
    this.stats.sets++;
  }

  delete(key) {
    return this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0, sets: 0 };
  }

  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      size: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? ((this.stats.hits / total) * 100).toFixed(2) + '%' : 'N/A',
      sets: this.stats.sets
    };
  }
}

// Instância singleton
const cache = new MemoryCache(300);

// Middleware Express para cache automático de GET requests
function cacheMiddleware(ttlSeconds = 300) {
  return (req, res, next) => {
    if (req.method !== 'GET') {
      // Invalidar cache em writes
      if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
        cache.clear();
      }
      return next();
    }

    const cacheKey = `route:${req.originalUrl}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }

    // Override res.json para capturar resposta
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      cache.set(cacheKey, body, ttlSeconds);
      res.setHeader('X-Cache', 'MISS');
      return originalJson(body);
    };

    next();
  };
}

module.exports = { cache, cacheMiddleware, MemoryCache };