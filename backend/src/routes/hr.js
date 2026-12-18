const express = require('express');
const multer = require('multer');
const { requireAuth, allowRoles } = require('../middleware/auth');
const { callAI } = require('../services/aiClient');
const { User, Job, Candidate, Employee, Leave, LearningPath, Conversation, Workflow } = require('../models');
const router = express.Router();

const HR_ROLES = ['admin', 'hr'];
const policyUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(pdf|md|txt)$/i.test(file.originalname || '');
    if (!allowed) {
      const error = new Error('Upload a PDF, Markdown (.md), or text (.txt) policy document.');
      error.status = 400;
      return cb(error);
    }
    cb(null, true);
  }
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const valid = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    cb(valid ? null : new Error('Only PDF resumes are supported.'), valid);
  }
});

router.use(requireAuth);

// Dashboard and recruitment -------------------------------------------------
router.get('/dashboard/summary', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try {
    const [jobs, candidates, employees, interviews, learning, recent, statusCounts, pendingLeaves] = await Promise.all([
      Job.countDocuments({ status: 'Open' }),
      Candidate.countDocuments(),
      Employee.countDocuments({ status: 'Active' }),
      Candidate.countDocuments({ status: 'Interview' }),
      LearningPath.countDocuments(),
      Candidate.find().sort({ createdAt: -1 }).limit(6).select('name headline status matchScore createdAt job').populate('job', 'title'),
      Candidate.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Leave.countDocuments({ status: 'Pending' })
    ]);
    const pipeline = ['New', 'Reviewing', 'Shortlisted', 'Interview', 'Offer', 'Hired'].map(status => ({
      status,
      count: statusCounts.find(item => item._id === status)?.count || 0
    }));
    res.json({
      metrics: { openJobs: jobs, candidates, employees, interviews, learningPaths: learning, pendingLeaves },
      pipeline,
      recentCandidates: recent
    });
  } catch (error) { next(error); }
});

router.get('/jobs', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try { res.json({ jobs: await Job.find().sort({ createdAt: -1 }) }); }
  catch (error) { next(error); }
});

router.post('/jobs', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const { title, department, location, employmentType, description, requiredSkills, minExperience } = req.body;
    if (!String(title || '').trim()) return res.status(400).json({ message: 'Job title is required.' });
    const skills = Array.isArray(requiredSkills)
      ? requiredSkills.map(value => String(value).trim()).filter(Boolean)
      : String(requiredSkills || '').split(',').map(value => value.trim()).filter(Boolean);
    const job = await Job.create({
      title: String(title).trim(), department, location, employmentType, description,
      requiredSkills: skills, minExperience: Math.max(0, Number(minExperience || 0)), createdBy: req.user._id
    });
    res.status(201).json({ job });
  } catch (error) { next(error); }
});

router.patch('/jobs/:id/status', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    if (!['Open', 'On hold', 'Closed'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid job status.' });
    const job = await Job.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!job) return res.status(404).json({ message: 'Job not found.' });
    res.json({ job });
  } catch (error) { next(error); }
});

router.get('/candidates', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try { res.json({ candidates: await Candidate.find().sort({ createdAt: -1 }).limit(250).populate('job', 'title department') }); }
  catch (error) { next(error); }
});

router.post('/candidates/upload', allowRoles(...HR_ROLES), upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a PDF resume first.' });
    if (req.body.jobId && !(await Job.exists({ _id: req.body.jobId }))) return res.status(404).json({ message: 'Selected job was not found.' });
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: 'application/pdf' }), req.file.originalname);
    const parsed = await callAI('/api/resume/parse', { method: 'POST', body: form });
    let match = null;
    if (req.body.jobId) {
      const job = await Job.findById(req.body.jobId);
      match = await callAI('/api/matching/score', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate: parsed.candidate,
          job: { title: job.title, requiredSkills: job.requiredSkills, minExperience: job.minExperience }
        })
      });
    }
    const profile = parsed.candidate || {};
    const candidate = await Candidate.create({
      name: profile.name || req.body.name || 'Candidate', email: profile.email || '', phone: profile.phone || '',
      headline: profile.headline || '', skills: profile.skills || [], experienceYears: profile.experienceYears || 0,
      education: profile.education || '', summary: profile.summary || '', resumeText: parsed.extractedText || '',
      resumeFileName: req.file.originalname, job: req.body.jobId || null,
      matchScore: match?.score ?? null, matchExplanation: match?.explanation || ''
    });
    res.status(201).json({ candidate, extractionNotes: parsed.notes || [], matching: match });
  } catch (error) { next(error); }
});

router.patch('/candidates/:id/status', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const allowed = ['New', 'Reviewing', 'Shortlisted', 'Interview', 'Offer', 'Hired', 'Rejected'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid candidate status.' });
    const update = { status: req.body.status };
    if (typeof req.body.reviewerNotes === 'string') update.reviewerNotes = req.body.reviewerNotes;
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).populate('job', 'title');
    if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
    res.json({ candidate });
  } catch (error) { next(error); }
});

// Employee directory --------------------------------------------------------
router.get('/employees', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try { res.json({ employees: await Employee.find().sort({ name: 1 }).limit(500) }); }
  catch (error) { next(error); }
});

router.post('/employees', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const { name, email, role, department, location, skills, manager } = req.body;
    if (!String(name || '').trim()) return res.status(400).json({ message: 'Employee name is required.' });
    const employee = await Employee.create({
      name: String(name).trim(), email: String(email || '').trim().toLowerCase(), role, department, location,
      skills: Array.isArray(skills) ? skills : String(skills || '').split(',').map(x => x.trim()).filter(Boolean), manager
    });
    res.status(201).json({ employee });
  } catch (error) { next(error); }
});

// Leave requests and HR approvals ------------------------------------------
router.get('/leaves', async (req, res, next) => {
  try {
    const filter = HR_ROLES.includes(req.user.role) ? {} : { employee: req.user._id };
    if (req.query.status && ['Pending', 'Approved', 'Declined'].includes(req.query.status)) filter.status = req.query.status;
    const leaves = await Leave.find(filter).sort({ createdAt: -1 }).populate('employee', 'name email').populate('reviewedBy', 'name email');
    res.json({ leaves });
  } catch (error) { next(error); }
});

router.get('/leaves/my', async (req, res, next) => {
  try {
    const leaves = await Leave.find({ employee: req.user._id }).sort({ createdAt: -1 }).populate('reviewedBy', 'name');
    res.json({ leaves });
  } catch (error) { next(error); }
});

router.post('/leaves', async (req, res, next) => {
  try {
    const { type, startDate, endDate, reason } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!startDate || !endDate || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({ message: 'Provide valid start and end dates. The end date cannot be before the start date.' });
    }
    if (!['Annual', 'Sick', 'Personal', 'Unpaid'].includes(type)) return res.status(400).json({ message: 'Choose a valid leave type.' });
    const leave = await Leave.create({ employee: req.user._id, employeeName: req.user.name, type, startDate: start, endDate: end, reason: String(reason || '').trim() });
    res.status(201).json({ leave });
  } catch (error) { next(error); }
});

router.patch('/leaves/:id/status', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const { status, reviewNote = '' } = req.body;
    if (!['Approved', 'Declined'].includes(status)) return res.status(400).json({ message: 'Choose Approved or Declined.' });
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: 'Leave request not found.' });
    if (leave.status !== 'Pending') return res.status(409).json({ message: `This request has already been ${leave.status.toLowerCase()}.` });
    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    leave.reviewNote = String(reviewNote).trim();
    await leave.save();
    await leave.populate('employee', 'name email');
    await leave.populate('reviewedBy', 'name email');
    res.json({ leave });
  } catch (error) { next(error); }
});

router.get('/notifications', async (req, res, next) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return res.json({ count: 0, items: [] });
    const pending = await Leave.find({ status: 'Pending' }).sort({ createdAt: -1 }).limit(5).select('employeeName type startDate endDate createdAt');
    res.json({ count: await Leave.countDocuments({ status: 'Pending' }), items: pending.map(item => ({ id: item._id, title: `${item.employeeName} submitted ${item.type.toLowerCase()} leave`, createdAt: item.createdAt, href: '/leave-management' })) });
  } catch (error) { next(error); }
});

// Learning ------------------------------------------------------------------
router.get('/learning/paths', async (req, res, next) => {
  try { res.json({ paths: await LearningPath.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20) }); }
  catch (error) { next(error); }
});

router.post('/learning/path', async (req, res, next) => {
  try {
    const targetRole = String(req.body.targetRole || '').trim();
    if (!targetRole) return res.status(400).json({ message: 'Target role is required.' });
    const result = await callAI('/api/learning/path', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetRole, currentSkills: req.body.currentSkills || [], experienceLevel: req.body.experienceLevel || 'Beginner' })
    });
    const saved = await LearningPath.create({ user: req.user._id, targetRole, currentSkills: req.body.currentSkills || [], path: result });
    res.status(201).json({ path: saved });
  } catch (error) { next(error); }
});

router.post('/learning/quiz', async (req, res, next) => {
  try {
    if (!String(req.body.topic || '').trim()) return res.status(400).json({ message: 'Quiz topic is required.' });
    const quiz = await callAI('/api/learning/quiz', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: req.body.topic, difficulty: req.body.difficulty || 'Beginner' })
    });
    res.json({ quiz });
  } catch (error) { next(error); }
});

// Company policy library ----------------------------------------------------
router.get('/policies/documents', async (_req, res, next) => {
  try {
    const result = await callAI('/api/policies/documents');
    res.json(result);
  } catch (error) { next(error); }
});

router.get('/policies/documents/:filename', async (req, res, next) => {
  try {
    const result = await callAI(`/api/policies/documents/${encodeURIComponent(req.params.filename)}`);
    res.json(result);
  } catch (error) { next(error); }
});

router.post('/policies/documents', allowRoles(...HR_ROLES), policyUpload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a policy document to upload.' });
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype || 'application/octet-stream' }), req.file.originalname);
    const result = await callAI('/api/policies/documents', { method: 'POST', body: form });
    res.status(201).json(result);
  } catch (error) { next(error); }
});

router.delete('/policies/documents/:filename', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const result = await callAI(`/api/policies/documents/${encodeURIComponent(req.params.filename)}`, { method: 'DELETE' });
    res.json(result);
  } catch (error) { next(error); }
});

// Policy assistant with per-user conversation history ----------------------
router.get('/chat/history', async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json({ messages: conversation?.messages || [] });
  } catch (error) { next(error); }
});

router.delete('/chat/history', async (req, res, next) => {
  try {
    await Conversation.deleteMany({ user: req.user._id });
    res.json({ message: 'Conversation history cleared.' });
  } catch (error) { next(error); }
});

router.post('/chat', async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    if (!message) return res.status(400).json({ message: 'Type a message first.' });
    let conversation = await Conversation.findOne({ user: req.user._id }).sort({ updatedAt: -1 });
    if (!conversation) conversation = new Conversation({ user: req.user._id, messages: [] });
    const history = conversation.messages.slice(-10).map(item => ({ role: item.role, content: item.content }));
    const answer = await callAI('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history })
    });
    conversation.messages.push(
      { role: 'user', content: message },
      { role: 'assistant', content: answer.answer, sources: answer.sources || [], grounded: Boolean(answer.grounded) }
    );
    conversation.messages = conversation.messages.slice(-40);
    await conversation.save();
    res.json(answer);
  } catch (error) { next(error); }
});

// People analytics ----------------------------------------------------------
router.get('/analytics/people', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try {
    const [departments, skills, headcount] = await Promise.all([
      Employee.aggregate([{ $match: { status: 'Active' } }, { $group: { _id: '$department', value: { $sum: 1 } } }, { $sort: { value: -1 } }]),
      Employee.aggregate([{ $unwind: '$skills' }, { $group: { _id: '$skills', value: { $sum: 1 } } }, { $sort: { value: -1 } }, { $limit: 8 }]),
      Employee.countDocuments({ status: 'Active' })
    ]);
    res.json({ departments, topSkills: skills, headcount });
  } catch (error) { next(error); }
});

// Workflow tasks ------------------------------------------------------------
router.get('/workflows', allowRoles(...HR_ROLES), async (_req, res, next) => {
  try { res.json({ workflows: await Workflow.find().sort({ createdAt: -1 }).limit(100) }); }
  catch (error) { next(error); }
});

router.post('/workflows', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    if (!String(req.body.title || '').trim()) return res.status(400).json({ message: 'Workflow title is required.' });
    const workflow = await Workflow.create({
      title: String(req.body.title).trim(), type: req.body.type, description: req.body.description,
      dueDate: req.body.dueDate || null, owner: req.body.owner, createdBy: req.user._id
    });
    res.status(201).json({ workflow });
  } catch (error) { next(error); }
});

router.patch('/workflows/:id/status', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    if (!['Pending', 'In progress', 'Completed'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid workflow status.' });
    const workflow = await Workflow.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!workflow) return res.status(404).json({ message: 'Workflow not found.' });
    res.json({ workflow });
  } catch (error) { next(error); }
});

router.post('/workflows/interview-assist', allowRoles(...HR_ROLES), async (req, res, next) => {
  try {
    const suggestion = await callAI('/api/workflows/interview-assist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body)
    });
    res.json({ suggestion });
  } catch (error) { next(error); }
});

router.get('/policies', (_req, res) => res.json({ policies: [
  { title: 'Annual Leave', description: 'Submit planned annual leave requests in advance. Requests remain pending until reviewed by HR.' },
  { title: 'Sick Leave', description: 'Notify your manager as early as practical when you are unwell. HR may request supporting documentation according to company policy.' },
  { title: 'Remote Work', description: 'Remote work arrangements should be agreed with your manager and follow team security requirements.' },
  { title: 'Code of Conduct', description: 'Treat colleagues respectfully, protect confidential information, and report workplace concerns through approved channels.' }
] }));

module.exports = router;
