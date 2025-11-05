const express = require('express');
const router = express.Router();
const Session = require('../models/Session');

// Bulk insert: expects { sessions: [{ origin, seconds, timestamp }] }
router.post('/bulk', async (req, res) => {
  try {
    const { sessions } = req.body;
    if (!Array.isArray(sessions)) return res.status(400).json({ error: 'sessions must be array' });
    const docs = sessions.map(s => ({ origin: s.origin, seconds: s.seconds, timestamp: s.timestamp ? new Date(s.timestamp) : new Date() }));
    const inserted = await Session.insertMany(docs);
    return res.json({ insertedCount: inserted.length });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
});

// Read with sort / skip / limit and exact website filter (A2: domain + www.domain)
router.get('/', async (req, res) => {
  try {
    const { sort='timestamp', order='desc', skip=0, limit=20, origin, website } = req.query;
    const q = {};
    // 'origin' kept for backward compatibility (exact match on stored origin)
    if (origin) q.origin = origin;

    // 'website' implements A2: match both domain and www.domain
    if (website) {
      const clean = website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      q.origin = { $in: [clean, 'www.' + clean] };
    }

    const cursor = Session.find(q).sort({ [sort]: order === 'desc' ? -1 : 1 }).skip(parseInt(skip)).limit(parseInt(limit));
    const data = await cursor.exec();
    return res.json({ data });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
});

// Update one
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const update = req.body;
    const result = await Session.updateOne({ _id: id }, { $set: update });
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
});

// Delete
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await Session.deleteOne({ _id: id });
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;