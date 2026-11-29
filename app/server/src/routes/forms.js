import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listForms, getForm } from '../services/formService.js';
import { castBallot, checkReceipt } from '../services/voteService.js';

const r = Router();

/** GET /api/forms — every form, with its phase and remaining milliseconds (drives the countdown). */
r.get('/', requireAuth, (req, res, next) => {
  try { res.json({ forms: listForms() }); } catch (e) { next(e); }
});

/** GET /api/forms/:id — one form, its options, and whether this user may vote right now. */
r.get('/:id', requireAuth, (req, res, next) => {
  try { res.json(getForm(req.user.username, req.params.id)); } catch (e) { next(e); }
});

/** POST /api/forms/:id/vote  { optionId } */
r.post('/:id/vote', requireAuth, (req, res, next) => {
  try {
    const { optionId } = req.body || {};
    res.status(201).json(castBallot(req.user, req.params.id, optionId));
  } catch (e) { next(e); }
});

export default r;

/** Receipt lookup is public on purpose: a voter may check it after their session expires. */
export const receiptRouter = Router();
receiptRouter.get('/:code', (req, res, next) => {
  try { res.json(checkReceipt(req.params.code)); } catch (e) { next(e); }
});
