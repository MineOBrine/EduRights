const User = require('../models/User');

async function getMe(req, res) {
  try {
    const user = await User.findById(req.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch user', error: err.message });
  }
}

module.exports = { getMe };