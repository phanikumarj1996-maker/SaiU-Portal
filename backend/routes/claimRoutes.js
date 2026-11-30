const express = require('express');
const Claim = require('../models/ClaimModel');
const Item = require('../models/ItemModel');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Submit a claim (student)
router.post('/', protect, async (req, res) => {
  try {
    const { itemId, proofDescription } = req.body;
    if (!itemId || !proofDescription) {
      return res.status(400).json({ message: 'Item ID and proof description are required' });
    }

    const claim = await Claim.create({
      item: itemId,
      claimant: req.user.id,
      proofDescription
    });

    res.status(201).json(claim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get logged-in user's claims
router.get('/my-claims', protect, async (req, res) => {
  try {
    const claims = await Claim.find({ claimant: req.user.id })
      .populate('item', 'title type status location')
      .sort({ createdAt: -1 });
    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all claims (admin)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate('item', 'title type status location')
      .populate('claimant', 'name email')
      .sort({ createdAt: -1 });
    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Approve or Reject claim (admin)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    claim.status = req.body.status;
    await claim.save();

    if (req.body.status === 'Approved') {
      await Item.findByIdAndUpdate(claim.item, { status: 'Resolved' });
    }

    res.json(claim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete a claim (claimant or admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    if (claim.claimant.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized action' });
    }

    await claim.deleteOne();
    res.json({ message: 'Claim deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;