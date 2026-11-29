import { Router } from 'express';
import {
  requestOtp, verifyOtp, logout, me,
} from '../services/authService.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();

/** POST /api/auth/request-otp  { username, password } -> { challengeId, sentTo, expiresAt } */
r.post('/request-otp', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    res.json(await requestOtp(username, password));
  } catch (e) { next(e); }
});

/** POST /api/auth/verify  { challengeId, code } -> { token, user } */
r.post('/verify', (req, res, next) => {
  try {
    const { challengeId, code } = req.body || {};
    res.json(verifyOtp(challengeId, code));
  } catch (e) { next(e); }
});

r.post('/logout', requireAuth, (req, res, next) => {
  try { res.json(logout(req.token)); } catch (e) { next(e); }
});

r.get('/me', requireAuth, (req, res, next) => {
  try { res.json({ user: me(req.user.username) }); } catch (e) { next(e); }
});

export default r;
