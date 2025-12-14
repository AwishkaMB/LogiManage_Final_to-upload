exports.updateWarrantyDate = async (req, res) => {
  try {
    const { warrantyDate } = req.body;
    let item = await IncomingItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    item.warrantyDate = warrantyDate;
    await item.save();
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
const IncomingItem = require('../models/IncomingItem');
const Notification = require('../models/Notification');
const User = require('../models/User');

exports.createIncomingItem = async (req, res) => {
  try {
    console.log('[createIncomingItem] payload:', req.body);
    const { 
      orderId, 
      itemName, 
      quantity, 
      description, 
      expectedDeliveryDate,
      supplierName,
      supplierContact,
      warrantyDate
    } = req.body;

    // Prevent adding the same order ID more than once through the single-item endpoint
    // If any item already exists with this orderId, block this request and instruct to use batch
    const existingForOrder = await IncomingItem.exists({ orderId });
    if (existingForOrder) {
      return res.status(400).json({
        success: false,
        message: `Order ID "${orderId}" already exists. You cannot add the same order twice.`
      });
    }

    // Create new incoming item
    const incomingItem = await IncomingItem.create({
      orderId,
      itemName,
      quantity,
      description,
      expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : undefined,
      supplierName,
      supplierContact,
      warrantyDate: warrantyDate ? new Date(warrantyDate) : undefined,
      status: 'pending',
      createdBy: req.user.id
    });

    // Send notification to all security officers
    const securityUsers = await User.find({ role: 'security' });
    const notifications = securityUsers.map(user => ({
      user: user._id,
      message: `New order received: ${orderId} (${itemName})`,
      link: `/view-orders?orderId=${orderId}`
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    res.status(201).json({
      success: true,
      data: incomingItem
    });
  } catch (error) {
    console.error('[createIncomingItem] error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Batch create endpoint to create multiple items under the same order in one atomic operation
exports.createIncomingItemsBatch = async (req, res) => {
  try {
    console.log('[createIncomingItemsBatch] payload:', req.body);
    const {
      orderId,
      expectedDeliveryDate,
      supplierName,
      supplierContact,
      items // array of { itemName, quantity, description, warrantyDate }
    } = req.body;

    if (!orderId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'orderId and items[] are required' });
    }

    // Disallow duplicates: if any item already exists for this order, abort
    const existing = await IncomingItem.exists({ orderId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Order ID "${orderId}" already exists. You cannot add the same order twice.`
      });
    }

    const docs = items.map((it) => ({
      orderId,
      itemName: it.itemName,
      quantity: it.quantity,
      description: it.description,
      expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : undefined,
      supplierName,
      supplierContact,
      warrantyDate: it.warrantyDate ? new Date(it.warrantyDate) : undefined,
      status: 'pending',
      createdBy: req.user.id
    }));

    const created = await IncomingItem.insertMany(docs);

    // Notify security officers once for the whole order
    const securityUsers = await User.find({ role: 'security' });
    const notifications = securityUsers.map(user => ({
      user: user._id,
      message: `New order received: ${orderId} (${items.length} item${items.length > 1 ? 's' : ''})`,
      link: `/view-orders?orderId=${orderId}`
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    res.status(201).json({ success: true, count: created.length, data: created });
  } catch (error) {
    console.error('[createIncomingItemsBatch] error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Helper function to get the effective quantity 
const getEffectiveQuantity = (item) => {
  return item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
    ? item.securityCheck.receivedQuantity 
    : item.quantity;
};

// Helper function to get the usable quantity 
const getUsableQuantity = (item) => {
  const effectiveQuantity = getEffectiveQuantity(item);
  const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
  return Math.max(0, effectiveQuantity - damagedQuantity);
};

exports.getIncomingItems = async (req, res) => {
  try {
    let query = {};
    
    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }
    
    // Filter by role-specific criteria
    if (req.user.role === 'security') {
      // Security officers see items that are pending or received
      if (!req.query.status) {
        query.status = { $in: ['pending', 'received'] };
      }
    } else if (req.user.role === 'quality') {
      // Quality officers see items that have been received but not yet inspected or are in inspection
      if (!req.query.status) {
        query.$or = [
          { status: 'received' },
          { status: 'inspected' }
        ];
      }
    }
    
    // Get items with populated user references
    const items = await IncomingItem.find(query)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getIncomingItemById = async (req, res) => {
  try {
    const item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email');
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.searchIncomingItemsByOrderId = async (req, res) => {
  try {
    const searchTerm = req.params.searchTerm;
    
    const items = await IncomingItem.find({ 
      $or: [
        { orderId: { $regex: searchTerm, $options: 'i' } },
        { itemName: { $regex: searchTerm, $options: 'i' } }
      ]
    })
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateSecurityCheck = async (req, res) => {
  try {
    const { isReceived, receivedQuantity, notes } = req.body;
    
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }

    // Validate received quantity if provided
    if (isReceived && receivedQuantity !== undefined) {
      if (receivedQuantity < 0) {
        return res.status(400).json({
          success: false,
          message: 'Received quantity cannot be negative'
        });
      }
    }
    
    // Update security check details
    item.securityCheck = {
      isReceived,
      receivedDate: isReceived ? new Date() : null,
      receivedBy: isReceived ? req.user.id : null,
      receivedQuantity: isReceived ? receivedQuantity : null,
      notes
    };
    
    // Update item status based on security check
    if (isReceived) {
      item.status = 'received';
    }
    
    // Save updated item
    await item.save();

    // Send notification to all quality officers if item is received
    if (isReceived) {
      const User = require('../models/User');
      const Notification = require('../models/Notification');
      const qualityUsers = await User.find({ role: 'quality' });
      const notifications = qualityUsers.map(user => ({
        user: user._id,
        message: `New order received and ready for quality check: ${item.orderId}`,
        link: `/quality-check?orderId=${item.orderId}`
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email');

    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateQualityCheck = async (req, res) => {
  try {
    const { isInspected, result, damagedQuantity, notes } = req.body;
    
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
    // Ensure item has been received by security first
    if (!item.securityCheck.isReceived) {
      return res.status(400).json({
        success: false,
        message: 'Item must be received by security before quality inspection'
      });
    }

    // Get effective quantity (received quantity if available)
    const effectiveQuantity = item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
      ? item.securityCheck.receivedQuantity 
      : item.quantity;

    // Validate damaged quantity
    if (damagedQuantity !== undefined && damagedQuantity !== null) {
      if (damagedQuantity < 0) {
        return res.status(400).json({
          success: false,
          message: 'Damaged quantity cannot be negative'
        });
      }
      if (damagedQuantity > effectiveQuantity) {
        return res.status(400).json({
          success: false,
          message: `Damaged quantity cannot exceed total received quantity (${effectiveQuantity})`
        });
      }
    }
    
    // Update quality check details
    item.qualityCheck = {
      isInspected,
      inspectionDate: isInspected ? new Date() : null,
      inspectedBy: isInspected ? req.user.id : null,
      result: result || 'pending',
      damagedQuantity: damagedQuantity || 0,
      notes
    };
    
    // Update item status based on quality check
    if (isInspected) {
      item.status = 'inspected';
      
      // If item is approved or rejected, update status accordingly
      if (result === 'passed') {
        item.status = 'approved';
      } else if (result === 'failed') {
        item.status = 'rejected';
      }
    }
    
    // Save updated item
    await item.save();

    // Send notification to all logistics officers if item is inspected
    if (isInspected) {
      const User = require('../models/User');
      const Notification = require('../models/Notification');
      const logisticsUsers = await User.find({ role: 'logistics' });
      const notifications = logisticsUsers.map(user => ({
        user: user._id,
        message: `Order ${item.orderId} has been checked by quality officer and is ready for logistics processing`,
        link: `/manage-items?orderId=${item.orderId}`
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email');

    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateLogisticsProcessing = async (req, res) => {
  try {
    const { isProcessed, storageLocation, notes } = req.body;
    
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
  // Ensure item has been inspected by quality officer first
  if (!item.qualityCheck.isInspected && !item.securityCheck.isReceived) {
    return res.status(400).json({
      success: false,
      message: 'Item must be inspected by quality officer or received by security officer before logistics processing'
    });
  }
    
    // Update logistics processing details
    item.logisticsProcessing = {
      isProcessed,
      processedDate: isProcessed ? new Date() : null,
      processedBy: isProcessed ? req.user.id : null,
      storageLocation,
      notes,
      // Preserve any existing storage history and stored quantity
      storageHistory: item.logisticsProcessing.storageHistory || [],
      storedQuantity: item.logisticsProcessing.storedQuantity || 0
    };
    
    // Update item status based on logistics processing and stored quantity
    if (isProcessed) {
      // Only mark as stored if all usable items have been stored
      const usableQuantity = getUsableQuantity(item);
      if (item.logisticsProcessing.storedQuantity >= usableQuantity) {
        item.status = 'stored';
      } else {
        // Otherwise keep it as approved or received
        item.status = item.qualityCheck.isInspected ? 'approved' : 'received';
      }
    }
    
    // Save updated item
    await item.save();
    
    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email');
    
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.storePartialQuantity = async (req, res) => {
  try {
    const { quantity, storageLocation, notes, warrantyDate } = req.body;
    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity to store is required'
      });
    }
    let item = await IncomingItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    // Ensure item has been approved by quality officer
    if (item.status !== 'approved' && item.status !== 'stored' && item.status !== 'received') {
      return res.status(400).json({
        success: false,
        message: 'Item must be approved by quality officer or received by security officer before storing'
      });
    }
    // Calculate how many items we can still store based on usable quantity (excluding damaged items)
    const usableQuantity = getUsableQuantity(item);
    const remainingQuantity = usableQuantity - (item.logisticsProcessing.storedQuantity || 0);
    if (quantity > remainingQuantity) {
      const effectiveQuantity = getEffectiveQuantity(item);
      const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
      return res.status(400).json({
        success: false,
        message: `Cannot store more than the remaining usable quantity (${remainingQuantity} out of ${usableQuantity} usable, ${damagedQuantity} damaged, ${effectiveQuantity} total received)`
      });
    }
    const now = new Date();
    // Create a new storage history entry
    const storageEntry = {
      date: now,
      quantity: quantity,
      location: storageLocation,
      storedBy: req.user.id,
      notes: notes
    };
    // Initialize storage history array if it doesn't exist
    if (!item.logisticsProcessing.storageHistory) {
      item.logisticsProcessing.storageHistory = [];
    }
    // Add the new storage entry to history
    item.logisticsProcessing.storageHistory.push(storageEntry);
    // Update stored quantity
    item.logisticsProcessing.storedQuantity = (item.logisticsProcessing.storedQuantity || 0) + quantity;
    item.logisticsProcessing.lastStorageDate = now;
    // Update warranty date if provided
    if (warrantyDate) {
      item.warrantyDate = warrantyDate;
    }
    // Update logistics processing details if not already processed
    if (!item.logisticsProcessing.isProcessed) {
      item.logisticsProcessing.isProcessed = true;
      item.logisticsProcessing.processedDate = now;
      item.logisticsProcessing.processedBy = req.user.id;
      item.logisticsProcessing.storageLocation = storageLocation;
      item.logisticsProcessing.notes = notes;
    }
    // Update item status to 'stored' ONLY if all usable quantity has been stored
    if (item.logisticsProcessing.storedQuantity >= usableQuantity) {
      item.status = 'stored';
    } else {
      if (item.status !== 'approved' && item.status !== 'received') {
        item.status = item.qualityCheck.isInspected ? 'approved' : 'received';
      }
    }
    await item.save();
    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('logisticsProcessing.storageHistory.storedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email');
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateDepartmentTransfer = async (req, res) => {
  try {
    const { isTransferred, department, recipientName, recipientSignature, notes } = req.body;
    
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
    // Ensure item has been processed by logistics officer first
    if (!item.logisticsProcessing.isProcessed) {
      return res.status(400).json({
        success: false,
        message: 'Item must be processed by logistics officer before department transfer'
      });
    }
    
    // Update department transfer details
    item.departmentTransfer = {
      isTransferred,
      transferDate: isTransferred ? new Date() : null,
      transferredBy: isTransferred ? req.user.id : null,
      transferredQuantity: item.quantity,
      transferHistory: [
        {
          date: new Date(),
          quantity: item.quantity,
          department,
          recipientName,
          recipientSignature,
          transferredBy: req.user.id,
          notes
        }
      ]
    };
    
    // Update item status based on department transfer
    if (isTransferred) {
      item.status = 'transferred';
    }
    
    // Save updated item
    await item.save();
    
    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email')
      .populate('departmentTransfer.transferHistory.transferredBy', 'name email');
    
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.transferPartialQuantity = async (req, res) => {
  try {
    const { quantity, department, recipientName, recipientSignature, notes } = req.body;
    
    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity to transfer is required'
      });
    }
    
    if (!department || !recipientName) {
      return res.status(400).json({
        success: false,
        message: 'Department and recipient name are required'
      });
    }
    
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
    // Ensure item has been stored by logistics officer
    if (item.status !== 'stored' && item.status !== 'transferred') {
      return res.status(400).json({
        success: false,
        message: 'Item must be stored before transferring to a department'
      });
    }
    
    // Calculate available quantity for transfer
    const storedQuantity = item.logisticsProcessing.storedQuantity || 0;
    const transferredQuantity = item.departmentTransfer.transferredQuantity || 0;
    const availableQuantity = storedQuantity - transferredQuantity;
    
    if (quantity > availableQuantity) {
      return res.status(400).json({
        success: false,
        message: `Cannot transfer more than the available quantity (${availableQuantity})`
      });
    }
    
    const now = new Date();
    
    // Create a new transfer history entry
    const transferEntry = {
      date: now,
      quantity: quantity,
      department,
      recipientName,
      recipientSignature,
      transferredBy: req.user.id,
      notes
    };
    
    // Initialize transfer history array if it doesn't exist
    if (!item.departmentTransfer.transferHistory) {
      item.departmentTransfer.transferHistory = [];
    }
    
    // Add the new transfer entry to history
    item.departmentTransfer.transferHistory.push(transferEntry);
    
    // Update transferred quantity
    item.departmentTransfer.transferredQuantity = (item.departmentTransfer.transferredQuantity || 0) + quantity;
    item.departmentTransfer.transferDate = now;
    
    // Update department transfer details if not already transferred
    if (!item.departmentTransfer.isTransferred) {
      item.departmentTransfer.isTransferred = true;
      item.departmentTransfer.transferredBy = req.user.id;
    }
    
    // Update item status if all quantity has been transferred
    if (item.departmentTransfer.transferredQuantity >= storedQuantity) {
      item.status = 'transferred';
    }
  
    await item.save();
    
    // Get updated item with populated references
    item = await IncomingItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('securityCheck.receivedBy', 'name email')
      .populate('qualityCheck.inspectedBy', 'name email')
      .populate('logisticsProcessing.processedBy', 'name email')
      .populate('departmentTransfer.transferredBy', 'name email')
      .populate('departmentTransfer.transferHistory.transferredBy', 'name email');
    
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Mark damaged order as removed
exports.removeDamagedOrder = async (req, res) => {
  try {
    let item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }
    
    // Check if item has damaged quantity
    if (!item.qualityCheck || !item.qualityCheck.damagedQuantity || item.qualityCheck.damagedQuantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This item has no damaged quantity to remove'
      });
    }
    
    item.qualityCheck.damagedItemRemoved = true;
    item.qualityCheck.damagedItemRemovedDate = new Date();
    item.qualityCheck.damagedItemRemovedBy = req.user.id;
    
    // Save the updated item
    await item.save();
    
    res.status(200).json({
      success: true,
      message: 'Damaged order has been marked as removed',
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.deleteIncomingItem = async (req, res) => {
  try {
    const item = await IncomingItem.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Incoming item not found'
      });
    }

    // Delete the item
    await IncomingItem.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Item successfully deleted'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
