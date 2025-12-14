const express = require('express');
const router = express.Router();
const { 
  createIncomingItem,
  createIncomingItemsBatch,
  getIncomingItems,
  getIncomingItemById,
  searchIncomingItemsByOrderId,
  updateSecurityCheck,
  updateQualityCheck,
  updateLogisticsProcessing,
  storePartialQuantity,
  updateDepartmentTransfer,
  transferPartialQuantity,
  removeDamagedOrder,
  deleteIncomingItem
} = require('../controllers/itemController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', getIncomingItems);
router.get('/:id', getIncomingItemById);
router.get('/search/:searchTerm', searchIncomingItemsByOrderId);
router.post('/batch', authorize('logistics'), createIncomingItemsBatch);
router.post('/', authorize('logistics'), createIncomingItem);
router.put('/:id/security-check', authorize('security'), updateSecurityCheck);
router.put('/:id/quality-check', authorize('quality'), updateQualityCheck);
router.put('/:id/logistics-processing', authorize('logistics'), updateLogisticsProcessing);
router.put('/:id/store-partial', authorize('logistics'), storePartialQuantity);
router.put('/:id/remove-damaged', authorize('logistics'), removeDamagedOrder);
router.put('/:id/department-transfer', authorize('logistics'), updateDepartmentTransfer);
router.put('/:id/transfer-partial', authorize('logistics'), transferPartialQuantity);
router.delete('/:id', authorize('logistics'), deleteIncomingItem);
router.put('/:id/warranty', authorize('logistics'), require('../controllers/itemController').updateWarrantyDate);

module.exports = router;
