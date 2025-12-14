const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getNotifications, markNotificationRead, clearNotifications } = require('../controllers/notificationController');

router.use(authenticate);


router.get('/', getNotifications);
router.put('/:id/read', markNotificationRead);
router.delete('/clear', clearNotifications);

module.exports = router;
