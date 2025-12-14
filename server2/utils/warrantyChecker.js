const cron = require('node-cron');
const IncomingItem = require('../models/IncomingItem');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Check for items with warranties expiring in 7 days or 3 days
 * Sends notifications to all logistics officers
 */
async function checkWarrantyExpirations() {
  try {
    const now = new Date();
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    
    const threeDaysFromNow = new Date(now);
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    // Find items with warranty expiring in 7 days (between 6.5 and 7.5 days)
    const sevenDayWindow = new Date(now);
    sevenDayWindow.setDate(sevenDayWindow.getDate() + 6.5);
    const sevenDayWindowEnd = new Date(now);
    sevenDayWindowEnd.setDate(sevenDayWindowEnd.getDate() + 7.5);

    // Find items with warranty expiring in 3 days (between 2.5 and 3.5 days)
    const threeDayWindow = new Date(now);
    threeDayWindow.setDate(threeDayWindow.getDate() + 2.5);
    const threeDayWindowEnd = new Date(now);
    threeDayWindowEnd.setDate(threeDayWindowEnd.getDate() + 3.5);

    // Get all logistics officers
    const logisticsOfficers = await User.find({ role: 'logistics' });

    if (logisticsOfficers.length === 0) {
      console.log('No logistics officers found');
      return;
    }

    // Check for items expiring in 7 days
    const itemsExpiring7Days = await IncomingItem.find({
      warrantyDate: {
        $gte: sevenDayWindow,
        $lte: sevenDayWindowEnd
      }
    });

    // Check for items expiring in 3 days
    const itemsExpiring3Days = await IncomingItem.find({
      warrantyDate: {
        $gte: threeDayWindow,
        $lte: threeDayWindowEnd
      }
    });

    // Send notifications for 7-day warnings
    for (const item of itemsExpiring7Days) {
      const message = `⚠️ Warranty Alert: Item "${item.itemName}" (Order ID: ${item.orderId}) warranty expires in 7 days on ${item.warrantyDate.toLocaleDateString()}`;
      
      // Check if notification already sent today to avoid duplicates
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (const officer of logisticsOfficers) {
        const existingNotification = await Notification.findOne({
          user: officer._id,
          message: message,
          createdAt: { $gte: today }
        });

        if (!existingNotification) {
          await Notification.create({
            user: officer._id,
            message: message,
            type: 'warranty_warning',
            link: `/view-orders?orderId=${item.orderId}`,
            isRead: false
          });
          console.log(`7-day warranty notification sent for item: ${item.itemName} to ${officer.name}`);
        }
      }
    }

    // Send notifications for 3-day warnings
    for (const item of itemsExpiring3Days) {
      const message = `🔴 Urgent Warranty Alert: Item "${item.itemName}" (Order ID: ${item.orderId}) warranty expires in 3 days on ${item.warrantyDate.toLocaleDateString()}`;
      
      // Check if notification already sent today to avoid duplicates
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (const officer of logisticsOfficers) {
        const existingNotification = await Notification.findOne({
          user: officer._id,
          message: message,
          createdAt: { $gte: today }
        });

        if (!existingNotification) {
          await Notification.create({
            user: officer._id,
            message: message,
            type: 'warranty_urgent',
            link: `/view-orders?orderId=${item.orderId}`,
            isRead: false
          });
          console.log(`3-day urgent warranty notification sent for item: ${item.itemName} to ${officer.name}`);
        }
      }
    }

    if (itemsExpiring7Days.length === 0 && itemsExpiring3Days.length === 0) {
      console.log('No warranties expiring soon');
    }

  } catch (error) {
    console.error('Error checking warranty expirations:', error);
  }
}

/**
 * Initialize the warranty checker cron job
 * Runs every day at 9:00 AM
 */
function startWarrantyChecker() {
  // Run every day at 9:00 AM
  cron.schedule('0 9 * * *', () => {
    console.log('Running scheduled warranty expiration check...');
    checkWarrantyExpirations();
  });

  // Also run immediately on startup for testing
  console.log('Warranty checker initialized. Running initial check...');
  checkWarrantyExpirations();
}

module.exports = { startWarrantyChecker, checkWarrantyExpirations };
