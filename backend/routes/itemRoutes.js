const express = require('express');
const Item = require('../models/ItemModel');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Get all items with Keyword, Type, Category, Building Filter & Date Sort
router.get('/', async (req, res) => {
  try {
    const { keyword, category, building, listingType, order } = req.query;
    let filter = {};

    if (keyword) filter.title = { $regex: keyword, $options: 'i' };
    if (category) filter.category = category;
    if (building) filter.location = building;
    if (listingType) filter.type = listingType;

    const sortRule = order === 'oldest' ? { date: 1 } : { date: -1 };
    const records = await Item.find(filter).populate('reportedBy', 'name email').sort(sortRule);
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get logged-in user's items
router.get('/my-items', protect, async (req, res) => {
  try {
    const records = await Item.find({ reportedBy: req.user.id }).sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create item + Check for potential duplicate matches
router.post('/', protect, async (req, res) => {
  try {
    const { title, type, category, description, location, date, imageUrl } = req.body;
    if (!title || !type || !category || !description || !location || !date) {
      return res.status(400).json({ message: 'All required fields must be filled' });
    }

    const oppositeType = type === 'Lost' ? 'Found' : 'Lost';
    const possibleMatch = await Item.findOne({
      type: oppositeType,
      category,
      status: 'Open',
      title: { $regex: title.split(' ')[0], $options: 'i' }
    });

    const newItem = await Item.create({
      title,
      type,
      category,
      description,
      location,
      date,
      imageUrl: imageUrl || 'https://placehold.co/400x240/0f766e/ffffff?text=SaiTrack+Item',
      reportedBy: req.user.id
    });

    res.status(201).json({
      item: newItem,
      duplicateAlert: possibleMatch ? `Possible match found: "${possibleMatch.title}" (${possibleMatch.type} at ${possibleMatch.location})` : null
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update item status
router.put('/:id', protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    if (item.reportedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized action' });
    }

    item.status = req.body.status || item.status;
    await item.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete item
router.delete('/:id', protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    if (item.reportedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized action' });
    }

    await item.deleteOne();
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;