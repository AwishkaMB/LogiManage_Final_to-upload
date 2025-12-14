const mongoose = require('mongoose');

const IncomingItemSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: [true, 'Please provide an order ID'],
    trim: true,
  },
  itemName: {
    type: String,
    required: [true, 'Please provide an item name'],
    trim: true,
  },
  quantity: {
    type: Number,
    required: [true, 'Please provide a quantity'],
    min: [1, 'Quantity must be at least 1']
  },
  description: {
    type: String,
    trim: true,
  },
  warrantyDate: {
    type: Date,
    required: false,
  },
  expectedDeliveryDate: {
    type: Date,
  },
  supplierName: {
    type: String,
    trim: true,
  },
  supplierContact: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['pending', 'received', 'inspected', 'approved', 'rejected', 'stored', 'transferred'],
    default: 'pending'
  },
 
  securityCheck: {
    isReceived: {
      type: Boolean,
      default: false
    },
    receivedDate: {
      type: Date
    },
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    receivedQuantity: {
      type: Number,
      min: [0, 'Received quantity must be at least 0']
    },
    notes: {
      type: String,
      trim: true
    }
  },
 
  qualityCheck: {
    isInspected: {
      type: Boolean,
      default: false
    },
    inspectionDate: {
      type: Date
    },
    inspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    result: {
      type: String,
      enum: ['pending', 'passed', 'failed', 'conditional'],
      default: 'pending'
    },
    damagedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Damaged quantity cannot be negative']
    },
    notes: {
      type: String,
      trim: true
    },
    damagedItemRemoved: {
      type: Boolean,
      default: false
    },
    damagedItemRemovedDate: {
      type: Date
    },
    damagedItemRemovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
 
  logisticsProcessing: {
    isProcessed: {
      type: Boolean,
      default: false
    },
    processedDate: {
      type: Date
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    storageLocation: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true
    },
    storedQuantity: {
      type: Number,
      default: 0
    },
    lastStorageDate: {
      type: Date
    },
    storageHistory: [{
      date: {
        type: Date
      },
      quantity: {
        type: Number
      },
      location: {
        type: String
      },
      storedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      notes: {
        type: String
      }
    }]
  },
  departmentTransfer: {
    isTransferred: {
      type: Boolean,
      default: false
    },
    transferDate: {
      type: Date
    },
    transferredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    transferredQuantity: {
      type: Number,
      default: 0
    },
    transferHistory: [{
      date: {
        type: Date
      },
      quantity: {
        type: Number
      },
      department: {
        type: String
      },
      recipientName: {
        type: String
      },
      recipientSignature: {
        type: Boolean,
        default: false
      },
      transferredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      notes: {
        type: String
      }
    }]
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
});

IncomingItemSchema.index({ orderId: 1 });

module.exports = mongoose.model('IncomingItem', IncomingItemSchema);
