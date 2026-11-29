import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../core/db';
import { checkRateLimit, clearRateLimit, hashPassword, signToken, verifyPassword, verifyToken } from '../core/security';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'staff' | 'customer';
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

export function extractBearer(req: Request): AuthUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload || typeof payload.id !== 'number' || typeof payload.role !== 'string') {
    return null;
  }
  return {
    id: payload.id,
    username: String(payload.username || ''),
    email: String(payload.email || ''),
    fullName: String(payload.fullName || ''),
    role: payload.role as AuthUser['role'],
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = extractBearer(req);
  if (!user) {
    res.status(401).json({ error: 'Oturum açmanız gerekiyor.' });
    return;
  }
  req.authUser = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = extractBearer(req);
  if (!user || !['super_admin', 'admin', 'staff'].includes(user.role)) {
    res.status(403).json({ error: 'Bu işlem için yönetici yetkisi gereklidir.' });
    return;
  }
  req.authUser = user;
  next();
}

export function createAuthRouter(): Router {
  const router = Router();

  router.get('/admin-status', (_req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const adminRow = db
      .prepare("SELECT id FROM users WHERE role IN ('super_admin', 'admin') AND is_active = 1 LIMIT 1")
      .get();
    res.json({
      needsSetup: !envPasscode && !adminRow,
      envOverrideActive: Boolean(envPasscode),
    });
  });

  router.post('/admin-claim', (req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Ortam değişkeni üzerinden yönetici şifresi zaten yapılandırılmış.' });
      return;
    }
    const existing = db
      .prepare("SELECT id FROM users WHERE role IN ('super_admin', 'admin') LIMIT 1")
      .get();
    if (existing) {
      res.status(409).json({ error: 'İlk yönetici kurulumu zaten tamamlanmış.' });
      return;
    }

    const { username, email, fullName, password } = req.body || {};
    if (
      typeof username !== 'string' || username.trim().length < 3 ||
      typeof email !== 'string' || !email.includes('@') ||
      typeof fullName !== 'string' || fullName.trim().length < 2 ||
      typeof password !== 'string' || password.length < 8
    ) {
      res.status(400).json({ error: 'Geçerli kullanıcı adı, e-posta, ad soyad ve en az 8 karakterli parola giriniz.' });
      return;
    }

    const pwHash = hashPassword(password);
    const info = db
      .prepare(
        'INSERT INTO users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(username.trim().toLowerCase(), email.trim().toLowerCase(), fullName.trim(), pwHash, 'super_admin');

    db.prepare('INSERT INTO audit_logs (actor_username, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      username.trim().toLowerCase(), 'ADMIN_CLAIM', 'users', String(info.lastInsertRowid), 'İlk yönetici hesabı oluşturuldu.'
    );

    const token = signToken({
      id: Number(info.lastInsertRowid),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      fullName: fullName.trim(),
      role: 'super_admin',
    });

    res.status(201).json({
      token,
      user: {
        id: Number(info.lastInsertRowid),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        role: 'super_admin',
      },
    });
  });

  router.post('/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const { identifier, password, mode } = req.body || {};
    const rateKey = `login:${ip}:${String(identifier || '').slice(0, 40)}`;
    if (!checkRateLimit(rateKey, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Çok fazla başarısız deneme. Lütfen 15 dakika sonra tekrar deneyin.' });
      return;
    }

    if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim() || !password) {
      res.status(400).json({ error: 'Kullanıcı bilgisi ve parola zorunludur.' });
      return;
    }

    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (mode === 'admin' && envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        clearRateLimit(rateKey);
        const token = signToken({
          id: 0,
          username: 'env-admin',
          email: 'info@ulcmedya.com',
          fullName: 'Sistem Yöneticisi',
          role: 'super_admin',
        });
        res.json({
          token,
          user: { id: 0, username: 'env-admin', email: 'info@ulcmedya.com', fullName: 'Sistem Yöneticisi', role: 'super_admin' },
        });
        return;
      }
    }

    const cleanId = identifier.trim().toLowerCase();
    const user = db
      .prepare('SELECT id, username, email, full_name, password_hash, role, is_active FROM users WHERE lower(username) = ? OR lower(email) = ? LIMIT 1')
      .get(cleanId, cleanId) as
      | { id: number; username: string; email: string; full_name: string; password_hash: string; role: string; is_active: number }
      | undefined;

    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Kullanıcı adı veya parola hatalı.' });
      return;
    }

    if (mode === 'admin' && !['super_admin', 'admin', 'staff'].includes(user.role)) {
      res.status(403).json({ error: 'Bu hesap yönetim paneli erişimine sahip değil.' });
      return;
    }

    clearRateLimit(rateKey);
    const token = signToken({
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });

    db.prepare('INSERT INTO audit_logs (actor_username, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      user.username, 'LOGIN', 'users', String(user.id), `${mode || 'user'} girişi başarılı`
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });
  });

  router.post('/register', (req, res) => {
    const db = getDb();
    const { fullName, email, phone, companyName, password, linkGuestOrders } = req.body || {};
    if (
      typeof fullName !== 'string' || fullName.trim().length < 2 ||
      typeof email !== 'string' || !email.includes('@') ||
      typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10 ||
      typeof password !== 'string' || password.length < 6
    ) {
      res.status(400).json({ error: 'Ad soyad, geçerli e-posta, telefon ve en az 6 karakterli şifre zorunludur.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'Bu e-posta adresiyle kayıtlı bir hesap zaten mevcut.' });
      return;
    }

    const username = `${cleanEmail.split('@')[0].replace(/[^a-z0-9]/g, '')}_${crypto.randomBytes(2).toString('hex')}`;
    const pwHash = hashPassword(password);
    const info = db
      .prepare(
        'INSERT INTO users (username, email, full_name, phone, company_name, password_hash, role) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(username, cleanEmail, fullName.trim(), phone.trim(), String(companyName || '').trim(), pwHash, 'customer');

    const userId = Number(info.lastInsertRowid);
    if (linkGuestOrders) {
      db.prepare('UPDATE orders SET user_id = ? WHERE lower(email) = ? AND phone = ? AND user_id IS NULL').run(
        userId, cleanEmail, phone.trim()
      );
    }

    const token = signToken({
      id: userId,
      username,
      email: cleanEmail,
      fullName: fullName.trim(),
      role: 'customer',
    });

    res.status(201).json({
      token,
      user: {
        id: userId,
        username,
        email: cleanEmail,
        fullName: fullName.trim(),
        role: 'customer',
      },
    });
  });

  router.get('/me', requireAuth, (req, res) => {
    const db = getDb();
    if (req.authUser!.id === 0) {
      res.json({ user: req.authUser, addresses: [] });
      return;
    }
    const row = db
      .prepare('SELECT id, username, email, full_name, phone, company_name, tax_office, tax_no, role FROM users WHERE id = ?')
      .get(req.authUser!.id) as Record<string, unknown> | undefined;
    const addresses = db
      .prepare('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
      .all(req.authUser!.id);
    res.json({ user: row || req.authUser, addresses });
  });

  router.post('/change-password', requireAuth, (req, res) => {
    if (req.authUser!.id === 0) {
      res.status(400).json({ error: 'Ortam değişkeni şifresi Settings -> Secrets üzerinden güncellenir.' });
      return;
    }
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'Mevcut parola ve en az 8 karakterli yeni parola gereklidir.' });
      return;
    }
    const db = getDb();
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.authUser!.id) as { password_hash: string } | undefined;
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      res.status(401).json({ error: 'Mevcut parola doğrulanamadı.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.authUser!.id);
    res.json({ success: true });
  });

  return router;
}
