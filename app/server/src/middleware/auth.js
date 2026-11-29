import { userForToken } from '../services/authService.js';
import { unauthorized, forbidden } from '../errors.js';

/** Resolve the bearer token to a user, or refuse. */
export function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const user = userForToken(token);
  if (!user) return next(unauthorized('not_authenticated', 'Sign in first'));
  req.user = user;
  req.token = token;
  next();
}

/** Administrator only. Mounted on the router, so a route added later cannot miss it. */
export function requireAdmin(req, res, next) {
  if (!req.user) return next(unauthorized('not_authenticated', 'Sign in first'));
  if (req.user.role !== 'admin') return next(forbidden('forbidden_role', 'Administrator only'));
  next();
}
