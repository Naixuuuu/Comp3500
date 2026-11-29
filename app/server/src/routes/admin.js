import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import {
  createForm, updateForm, deleteForm, addOption, updateOption, deleteOption,
  setStatus, adminDetail, liveCounts, createUser, listUsers,
} from '../services/formService.js';
import { auditTrail } from '../services/reportService.js';

const r = Router();

// Every route below is administrator-only. The guard sits on the router so a route added later
// cannot ship without it.
r.use(requireAuth, requireAdmin);

r.get('/forms/:id', (req, res, next) => {
  try { res.json(adminDetail(req.params.id)); } catch (e) { next(e); }
});

r.post('/forms', (req, res, next) => {
  try { res.status(201).json(createForm(req.user, req.body || {})); } catch (e) { next(e); }
});

/** Edit a form, including its window — the customer asked for the countdown to be editable. */
r.patch('/forms/:id', (req, res, next) => {
  try { res.json(updateForm(req.user, req.params.id, req.body || {})); } catch (e) { next(e); }
});

r.delete('/forms/:id', (req, res, next) => {
  try { res.json(deleteForm(req.user, req.params.id)); } catch (e) { next(e); }
});

r.post('/forms/:id/options', (req, res, next) => {
  try { res.status(201).json(addOption(req.user, req.params.id, req.body || {})); } catch (e) { next(e); }
});

r.patch('/options/:id', (req, res, next) => {
  try { res.json(updateOption(req.user, req.params.id, req.body || {})); } catch (e) { next(e); }
});

r.delete('/options/:id', (req, res, next) => {
  try { res.json(deleteOption(req.user, req.params.id)); } catch (e) { next(e); }
});

r.post('/forms/:id/open', (req, res, next) => {
  try { res.json(setStatus(req.user, req.params.id, 'open')); } catch (e) { next(e); }
});

r.post('/forms/:id/close', (req, res, next) => {
  try { res.json(setStatus(req.user, req.params.id, 'closed')); } catch (e) { next(e); }
});

/** Live per-option counts. Administrator only — the customer's rule for real-time tallying. */
r.get('/forms/:id/live', (req, res, next) => {
  try { res.json(liveCounts(req.params.id)); } catch (e) { next(e); }
});

/** Account provisioning. No self-registration exists, deliberately: entitlement is an
 *  administrative act, so this endpoint is the only way an account comes into being. */
r.get('/users', (req, res, next) => {
  try { res.json({ users: listUsers() }); } catch (e) { next(e); }
});

r.post('/users', (req, res, next) => {
  try { res.status(201).json(createUser(req.user, req.body || {})); } catch (e) { next(e); }
});

r.get('/audit', (req, res, next) => {
  try { res.json({ entries: auditTrail(req.query.limit) }); } catch (e) { next(e); }
});

export default r;
