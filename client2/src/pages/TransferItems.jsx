import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, FiPackage, FiSend, FiUser, FiCalendar, 
  FiClock, FiTruck, FiArchive, FiList, FiInfo,
  FiEye, FiArrowDown, FiArrowUp, FiFileText, FiX,
  FiDownload, FiPrinter, FiAlertCircle
} from 'react-icons/fi';
import { searchItems, updateDepartmentTransfer, transferPartialQuantity } from '../utils/api';
import { generateTransferHistoryPDF, generateItemTransferDetailPDF } from '../utils/pdfService';
import './TransferItems.css';

const getEffectiveStoredQuantity = (item) => {
  return item.logisticsProcessing?.storedQuantity || 0;
};
const getEffectiveQuantity = (item) => {
  return item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
    ? item.securityCheck.receivedQuantity 
    : item.quantity;
};
const getUsableQuantity = (item) => {
  const effectiveQuantity = getEffectiveQuantity(item);
  const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
  return effectiveQuantity - damagedQuantity;
};

function TransferItems() {
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  
  const [department, setDepartment] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  
  const [transferQuantity, setTransferQuantity] = useState(1);
  
  // Validation 
  const [validationErrors, setValidationErrors] = useState({
    department: '',
    recipientName: '',
    transferQuantity: ''
  });
  
  const [formTouched, setFormTouched] = useState({
    department: false,
    recipientName: false,
    transferQuantity: false
  });
  
  const [showTransferHistory, setShowTransferHistory] = useState(false);
  const [transferHistoryItems, setTransferHistoryItems] = useState([]);
  const [transferHistoryLoading, setTransferHistoryLoading] = useState(false);
  const [transferHistoryFilter, setTransferHistoryFilter] = useState('all');
  const [transferHistorySearchTerm, setTransferHistorySearchTerm] = useState('');

  // Ref for the form container
  const formRef = useRef(null);

  useEffect(() => {
    loadStoredItems();
  }, []);
  
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setError('Please enter an order ID to search');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems(searchTerm);
      const storedItems = response.data.filter(item => 
        item.status === 'stored' || 
        (item.logisticsProcessing && item.logisticsProcessing.storedQuantity > 0)
      );
      
      setItems(storedItems);
      if (storedItems.length === 0) {
        setError('No stored items found with that order ID');
      } else {
        const orderGroups = storedItems.reduce((groups, item) => {
          if (!groups[item.orderId]) {
            groups[item.orderId] = [];
          }
          groups[item.orderId].push(item);
          return groups;
        }, {});
        
        Object.keys(orderGroups).forEach(orderId => {
          if (orderGroups[orderId].length > 1) {
            setSuccessMessage(`Found ${orderGroups[orderId].length} items for order ${orderId}`);
          }
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error searching for items');
    } finally {
      setLoading(false);
    }
  };
  
  const loadStoredItems = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems('', 'stored');
      setItems(response.data);
      if (response.data.length === 0) {
        setError('No items ready for department transfer');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading stored items');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSelectItem = (item) => {
    if (selectedItem && selectedItem._id === item._id) {
      setSelectedItem(null);
      return;
    }
    setSelectedItem(item);
    setDepartment(item.departmentTransfer?.department || '');
    setRecipientName(item.departmentTransfer?.recipientName || '');
    setTransferNotes(item.departmentTransfer?.notes || '');
    setTransferQuantity(1);
    setValidationErrors({
      department: '',
      recipientName: '',
      transferQuantity: ''
    });
    setFormTouched({
      department: false,
      recipientName: false,
      transferQuantity: false
    });
    setError('');
    setSuccessMessage('');
    // Scroll to form after a short delay to ensure render
    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  
  // Validation functions
  const validateDepartment = (department) => {
    if (!department || department.trim() === '') {
      return 'Department is required';
    }
    return '';
  };
  
  const validateRecipientName = (name) => {
    if (!name || name.trim() === '') {
      return 'Recipient name is required';
    } else if (name.trim().length < 3) {
      return 'Recipient name must be at least 3 characters';
    }
    return '';
  };
  
  const validateTransferQuantity = (quantity, item) => {
    if (!quantity || quantity <= 0) {
      return 'Quantity must be greater than 0';
    }
    
    if (!item) return '';
    
    const usableQuantity = getUsableQuantity(item);
    const transferredQuantity = item.departmentTransfer?.transferredQuantity || 0;
    const availableQuantity = usableQuantity - transferredQuantity;
    
    if (quantity > availableQuantity) {
      return `Cannot transfer more than the available quantity (${availableQuantity})`;
    }
    
    return '';
  };
  
  // Handle form field changes with validation
  const handleFieldChange = (field, value) => {
    switch (field) {
      case 'department':
        setDepartment(value);
        break;
      case 'recipientName':
        setRecipientName(value);
        break;
      case 'transferNotes':
        setTransferNotes(value);
        break;
      case 'transferQuantity':
        setTransferQuantity(parseInt(value) || 0);
        break;
      default:
        break;
    }
    
    if (formTouched[field]) {
      validateField(field, value);
    }
  };
  
  // Handle field blur for validation
  const handleBlur = (field) => {
    setFormTouched({
      ...formTouched,
      [field]: true
    });
    
    let value;
    switch (field) {
      case 'department':
        value = department;
        break;
      case 'recipientName':
        value = recipientName;
        break;
      case 'transferQuantity':
        value = transferQuantity;
        break;
      default:
        value = '';
    }
    
    validateField(field, value);
  };
  
  const validateField = (field, value) => {
    let errorMessage = '';
    
    switch (field) {
      case 'department':
        errorMessage = validateDepartment(value);
        break;
      case 'recipientName':
        errorMessage = validateRecipientName(value);
        break;
      case 'transferQuantity':
        errorMessage = validateTransferQuantity(value, selectedItem);
        break;
      default:
        break;
    }
    
    setValidationErrors({
      ...validationErrors,
      [field]: errorMessage
    });
    
    return errorMessage === '';
  };
  
  // Validate the entire form
  const validateForm = () => {
    const departmentError = validateDepartment(department);
    const recipientNameError = validateRecipientName(recipientName);
    const transferQuantityError = validateTransferQuantity(transferQuantity, selectedItem);
    
    setValidationErrors({
      department: departmentError,
      recipientName: recipientNameError,
      transferQuantity: transferQuantityError
    });
    
    setFormTouched({
      department: true,
      recipientName: true,
      transferQuantity: true
    });
    
    return !departmentError && !recipientNameError && !transferQuantityError;
  };
  
  const handleTransferSubmit = async () => {
    if (!selectedItem) return;
    
    if (!validateForm()) {
      return;
    }
    
    const damagedQuantity = selectedItem.qualityCheck?.damagedQuantity || 0;
    if (damagedQuantity > 0) {
      console.log(`Note: ${damagedQuantity} damaged items will remain and not be transferred`);
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      await updateDepartmentTransfer(selectedItem._id, {
        isTransferred: true,
        department,
        recipientName,
        notes: transferNotes
      });
      
      const updatedItems = items.filter(item => item._id !== selectedItem._id);
      
      setItems(updatedItems);
      setSelectedItem(null);
      setSuccessMessage(`Item transferred successfully! ${damagedQuantity > 0 ? `(${damagedQuantity} damaged items excluded from transfer)` : ''}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Error transferring item');
    } finally {
      setLoading(false);
    }
  };
  
  const handlePartialTransferSubmit = async () => {
    if (!selectedItem) return;
    
    if (!validateForm()) {
      return;
    }
    
    // Check if there are damaged items
    if (selectedItem.qualityCheck?.damagedQuantity > 0) {
      console.log(`Note: ${selectedItem.qualityCheck.damagedQuantity} damaged items will not be transferred`);
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      const response = await transferPartialQuantity(selectedItem._id, {
        quantity: transferQuantity,
        department,
        recipientName,
        notes: transferNotes
      });
      
      // If all quantity has been transferred, remove from list
      const storedQuantity = getEffectiveStoredQuantity(selectedItem);
      if (response.data.departmentTransfer.transferredQuantity >= storedQuantity) {
        const updatedItems = items.filter(item => item._id !== selectedItem._id);
        setItems(updatedItems);
        setSelectedItem(null);
      } else {
        const updatedItems = items.map(item => 
          item._id === selectedItem._id ? response.data : item
        );
        setItems(updatedItems);
        setSelectedItem(response.data);
      }
      
      setSuccessMessage(`${transferQuantity} items transferred successfully!`);
    } catch (err) {
      setError(err.response?.data?.message || 'Error transferring items');
    } finally {
      setLoading(false);
    }
  };

  // format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const loadTransferHistory = async () => {
    setTransferHistoryLoading(true);
    try {
      const response = await searchItems();
      
      const itemsWithTransferHistory = response.data.filter(item => 
        item.departmentTransfer && 
        item.departmentTransfer.transferHistory && 
        item.departmentTransfer.transferHistory.length > 0
      );
      
      setTransferHistoryItems(itemsWithTransferHistory);
    } catch (err) {
      console.error('Error loading transfer history:', err);
    } finally {
      setTransferHistoryLoading(false);
    }
  };

  const toggleTransferHistory = () => {
    const newShowHistory = !showTransferHistory;
    setShowTransferHistory(newShowHistory);
    if (newShowHistory && transferHistoryItems.length === 0) {
      loadTransferHistory();
    }
  };

  const handleTransferHistorySearch = async (e) => {
    e.preventDefault();
    setTransferHistoryLoading(true);
    try {
      const response = await searchItems(transferHistorySearchTerm);
      
      const itemsWithTransferHistory = response.data.filter(item => 
        item.departmentTransfer && 
        item.departmentTransfer.transferHistory && 
        item.departmentTransfer.transferHistory.length > 0
      );
      
      setTransferHistoryItems(itemsWithTransferHistory);
    } catch (err) {
      console.error('Error searching transfer history:', err);
    } finally {
      setTransferHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (showTransferHistory) {
      loadTransferHistory();
    }
  }, [showTransferHistory]);

  return (
    <div className="transfer-items-container">
      <div className="transfer-items-header">
        <h2 className="transfer-items-title">
          <FiSend className="transfer-items-title-icon" /> Transfer Items
        </h2>
        <p className="transfer-items-subtitle">
          Transfer stored orders to departments and maintain accurate records
        </p>
      </div>
      
      {/* messages */}
      {error && <div className="transfer-items-error-message">{error}</div>}
      {successMessage && <div className="transfer-items-success-message">{successMessage}</div>}
      
      {/* Search form */}
      <div className="transfer-items-search-container">
        <form onSubmit={handleSearch} className="transfer-items-search-form">
          <div className="transfer-items-search-input-container">
            <FiSearch className="transfer-items-search-icon" />
            <input
              type="text"
              placeholder="Search by Order ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="transfer-items-search-input"
            />
          </div>
          <button type="submit" className="transfer-items-search-button">Search</button>
        </form>
        <button 
          onClick={loadStoredItems} 
          className="transfer-items-secondary-button"
        >
          View All Stored Items
        </button>
      </div>
      
      {/* Main content area with item list and transfer form */}
      <div className="transfer-items-content">
        <div className="transfer-items-list-container">
          <h3 className="transfer-items-section-title">
            {items.length > 0 
              ? `${items.length} Items Ready for Transfer` 
              : `No Items Ready for Transfer`}
          </h3>
          
          {loading ? (
            <div className="transfer-items-loading">Loading...</div>
          ) : (
            <div className="transfer-items-list">
              {(() => {
                const orderGroups = items.reduce((groups, item) => {
                  if (!groups[item.orderId]) {
                    groups[item.orderId] = [];
                  }
                  groups[item.orderId].push(item);
                  return groups;
                }, {});
                
                return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                  <div key={orderId} className="transfer-items-order-group">
                    <div className="transfer-items-order-header">
                      <h4 className="transfer-items-order-id">Order ID: {orderId}</h4>
                      <span className="transfer-items-order-count">
                        {orderItems.length} {orderItems.length === 1 ? 'Order' : 'Orders'}
                      </span>
                    </div>
                    
                    {orderItems.map(item => (
                      <div 
                        key={item._id} 
                        className={`transfer-items-item-card ${selectedItem?._id === item._id ? 'selected' : ''}`}
                        onClick={() => handleSelectItem(item)}
                      >
                        <div className="transfer-items-item-header">
                          <div className="transfer-items-item-title">
                            <FiPackage className="transfer-items-item-icon" />
                            <h4>{item.itemName}</h4>
                          </div>
                          <span className={`transfer-items-item-status status-${item.status}`}>
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </span>
                        </div>
                        
                        <div className="transfer-items-item-details">
                          <div className="transfer-items-item-detail">
                            <strong>Stored:</strong> {getEffectiveStoredQuantity(item)} items
                            {item.qualityCheck?.damagedQuantity > 0 && (
                              <span style={{color: '#ef4444', fontSize: '0.85rem', marginLeft: '4px'}}>
                                ({item.qualityCheck.damagedQuantity} damaged)
                              </span>
                            )}
                          </div>
                          <div className="transfer-items-item-detail">
                            <strong>Available for Transfer:</strong> {getUsableQuantity(item) - (item.departmentTransfer.transferredQuantity || 0)} items
                          </div>
                          <div className="transfer-items-item-detail">
                            <strong>Location:</strong> {item.logisticsProcessing.storageLocation}
                          </div>
                          {item.departmentTransfer.transferredQuantity > 0 && (
                            <div className="transfer-items-item-detail">
                              <strong>Transferred:</strong> {item.departmentTransfer.transferredQuantity} of {getUsableQuantity(item)}
                            </div>
                          )}
                        </div>
                        
                        <div className="transfer-items-item-action">
                    
                        </div>
                      </div>
                    ))}
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
        
        {/* Selected item transfer form */}
        {selectedItem && (
          <div className="transfer-items-form-container" ref={formRef}>
            <div className="transfer-items-form-header">
              <h3 className="transfer-items-section-title">
                Transfer Item to Department
              </h3>
              <button 
                className="transfer-items-form-close" 
                onClick={() => setSelectedItem(null)}
              >
                <FiX />
              </button>
            </div>
            
            <div className="transfer-items-form-content">
              <div className="transfer-items-item-preview">
                <div className="transfer-items-item-preview-header">
                  <FiPackage className="transfer-items-item-preview-icon" />
                  <h4>{selectedItem.itemName}</h4>
                </div>
                
                <div className="transfer-items-details-grid">
                  <div className="transfer-items-detail-group">
                    <label>Order ID</label>
                    <div className="transfer-items-detail-value">{selectedItem.orderId}</div>
                  </div>
                  
                  <div className="transfer-items-detail-group">
                    <label>Total Quantity</label>
                    <div className="transfer-items-detail-value">
                      {getEffectiveQuantity(selectedItem)}
                      {getEffectiveQuantity(selectedItem) !== selectedItem.quantity && (
                        <span style={{color: '#6b7280', fontSize: '0.85rem', marginLeft: '4px'}}>
                          (Expected: {selectedItem.quantity})
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="transfer-items-detail-group">
                    <label>Storage Location</label>
                    <div className="transfer-items-detail-value">{selectedItem.logisticsProcessing.storageLocation}</div>
                  </div>
                  
                  {selectedItem.qualityCheck?.damagedQuantity > 0 && (
                    <div className="transfer-items-detail-group">
                      <label>Damaged Items</label>
                      <div className="transfer-items-detail-value" style={{color: '#ef4444'}}>
                        {selectedItem.qualityCheck.damagedQuantity} items (cannot transfer)
                      </div>
                    </div>
                  )}
                  
                  <div className="transfer-items-detail-group">
                    <label>Available for Transfer</label>
                    <div className="transfer-items-detail-value highlight">
                      {getUsableQuantity(selectedItem) - (selectedItem.departmentTransfer.transferredQuantity || 0)} items
                    </div>
                  </div>
                  
                  {selectedItem.departmentTransfer.transferredQuantity > 0 && (
                    <div className="transfer-items-detail-group full-width">
                      <label>Already Transferred</label>
                      <div className="transfer-items-detail-value">
                        {selectedItem.departmentTransfer.transferredQuantity} of {getUsableQuantity(selectedItem)} items
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="transfer-items-form-steps">
                <div className="transfer-items-form-step">
                  <div className="transfer-items-form-step-number">1</div>
                  <h5 className="transfer-items-form-step-title">Select Department</h5>
                  <select
                    id="department"
                    value={department}
                    onChange={(e) => handleFieldChange('department', e.target.value)}
                    onBlur={() => handleBlur('department')}
                    className={`transfer-items-form-select ${formTouched.department && validationErrors.department ? 'error' : ''}`}
                    required
                  >
                    <option value="">Select Department</option>
                    <option value="Administration">Administration</option>
                    <option value="Finance">Finance</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Operations">Operations</option>
                    <option value="Production">Production</option>
                    <option value="Research and Development">Research and Development</option>
                    <option value="Sales and Marketing">Sales and Marketing</option>
                  </select>
                  {formTouched.department && validationErrors.department && (
                    <div className="validation-error">
                      <FiAlertCircle className="validation-error-icon" /> {validationErrors.department}
                    </div>
                  )}
                </div>
                
                <div className="transfer-items-form-step">
                  <div className="transfer-items-form-step-number">2</div>
                  <h5 className="transfer-items-form-step-title">Recipient Information</h5>
                  <div className="transfer-items-form-group">
                    <label htmlFor="recipientName">
                      <FiUser className="transfer-items-input-icon" />
                      Recipient Name*
                    </label>
                    <input
                      type="text"
                      id="recipientName"
                      value={recipientName}
                      onChange={(e) => handleFieldChange('recipientName', e.target.value)}
                      onBlur={() => handleBlur('recipientName')}
                      className={`transfer-items-form-input ${formTouched.recipientName && validationErrors.recipientName ? 'error' : ''}`}
                      placeholder="Enter recipient's full name"
                      required
                    />
                    {formTouched.recipientName && validationErrors.recipientName && (
                      <div className="validation-error">
                        <FiAlertCircle className="validation-error-icon" /> {validationErrors.recipientName}
                      </div>
                    )}
                  </div>
                  

                </div>
                
                <div className="transfer-items-form-step">
                  <div className="transfer-items-form-step-number">3</div>
                  <h5 className="transfer-items-form-step-title">Transfer Details</h5>
                  <div className="transfer-items-form-group">
                    <label htmlFor="transferQuantity">
                      <FiPackage className="transfer-items-input-icon" />
                      Quantity to Transfer*
                    </label>
                    <div className="transfer-items-quantity-input-container">
                      <input
                        type="number"
                        id="transferQuantity"
                        value={transferQuantity}
                        onChange={(e) => handleFieldChange('transferQuantity', e.target.value)}
                        onBlur={() => handleBlur('transferQuantity')}
                        className={`transfer-items-form-input ${formTouched.transferQuantity && validationErrors.transferQuantity ? 'error' : ''}`}
                        min="1"
                        max={getUsableQuantity(selectedItem) - (selectedItem.departmentTransfer.transferredQuantity || 0)}
                        required
                      />
                      <div className="transfer-items-quantity-controls">
                        <button 
                          type="button" 
                          className="transfer-items-quantity-btn" 
                          onClick={() => {
                            const newValue = Math.max(1, transferQuantity - 1);
                            handleFieldChange('transferQuantity', newValue);
                          }}
                          disabled={transferQuantity <= 1}
                        >
                          -
                        </button>
                        <button 
                          type="button" 
                          className="transfer-items-quantity-btn" 
                          onClick={() => {
                            const max = getEffectiveStoredQuantity(selectedItem) - (selectedItem.departmentTransfer.transferredQuantity || 0);
                            const newValue = Math.min(max, transferQuantity + 1);
                            handleFieldChange('transferQuantity', newValue);
                          }}
                          disabled={transferQuantity >= getEffectiveStoredQuantity(selectedItem) - (selectedItem.departmentTransfer.transferredQuantity || 0)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    {formTouched.transferQuantity && validationErrors.transferQuantity && (
                      <div className="validation-error">
                        <FiAlertCircle className="validation-error-icon" /> {validationErrors.transferQuantity}
                      </div>
                    )}
                    <div className="transfer-items-input-helper">
                      <FiInfo className="transfer-items-helper-icon" />
                      <span>Available: {getEffectiveStoredQuantity(selectedItem) - (selectedItem.departmentTransfer.transferredQuantity || 0)} items</span>
                    </div>
                  </div>
                  
                  <div className="transfer-items-form-group full-width">
                    <label htmlFor="transferNotes">
                      <FiFileText className="transfer-items-input-icon" />
                      Transfer Notes:
                    </label>
                    <textarea
                      id="transferNotes"
                      value={transferNotes}
                      onChange={(e) => handleFieldChange('transferNotes', e.target.value)}
                      className="transfer-items-form-textarea"
                      placeholder="Enter any notes about the transfer, special handling instructions, etc."
                    ></textarea>
                  </div>
                </div>
              </div>
              
              <div className="transfer-items-form-actions">
                <div className="transfer-items-timestamp-info">
                  <div className="transfer-items-timestamp">
                    <FiCalendar className="transfer-items-timestamp-icon" />
                    <span>{new Date().toLocaleDateString()}</span>
                  </div>
                  <div className="transfer-items-timestamp">
                    <FiClock className="transfer-items-timestamp-icon" />
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>
                
                <div className="transfer-items-form-buttons">
                  <button 
                    onClick={handlePartialTransferSubmit} 
                    className="transfer-items-submit-button"
                    disabled={loading || !department || !recipientName || transferQuantity <= 0}
                  >
                    <FiSend /> Transfer {transferQuantity} {transferQuantity === 1 ? 'Item' : 'Items'}
                  </button>
                  
                  <button 
                    onClick={handleTransferSubmit} 
                    className="transfer-items-secondary-button"
                    disabled={loading || !department || !recipientName}
                  >
                    <FiArchive /> Transfer All ({getUsableQuantity(selectedItem) - (selectedItem.departmentTransfer?.transferredQuantity || 0)} items)
                  </button>
                </div>
              </div>
            </div>
            
            {/* Show transfer history if available */}
            {selectedItem.departmentTransfer.transferHistory && 
             selectedItem.departmentTransfer.transferHistory.length > 0 && (
              <div className="transfer-items-form-history">
                <div className="transfer-items-form-history-header">
                  <h4 className="transfer-items-form-history-title"><FiList /> Previous Transfers</h4>
  
                </div>
                <div className="transfer-items-form-history-list">
                  {selectedItem.departmentTransfer.transferHistory.map((entry, index) => (
                    <div key={index} className="transfer-items-form-history-item">
                      <div className="transfer-items-form-history-header">
                        <span className="transfer-items-form-history-date">{formatDate(entry.date)}</span>
                        <span className="transfer-items-form-history-quantity">{entry.quantity} items</span>
                      </div>
                      <div className="transfer-items-form-history-details">
                        <div className="transfer-items-form-history-detail">
                          <FiTruck className="transfer-items-form-history-icon" />
                          <span><strong>Department:</strong> {entry.department}</span>
                        </div>
                        <div className="transfer-items-form-history-detail">
                          <FiUser className="transfer-items-form-history-icon" />
                          <span><strong>Recipient:</strong> {entry.recipientName}</span>
                        </div>
                        {entry.notes && (
                          <div className="transfer-items-form-history-detail">
                            <FiFileText className="transfer-items-form-history-icon" />
                            <span><strong>Notes:</strong> {entry.notes}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* History view toggle button */}
      <div className="transfer-items-history-toggle">
        <button 
          onClick={toggleTransferHistory} 
          className="transfer-items-history-toggle-button"
        >
          {showTransferHistory ? (
            <>
              <FiArrowUp /> Hide Transfer History
            </>
          ) : (
            <>
              <FiArrowDown /> View Transfer History
            </>
          )}
        </button>
      </div>

      {/* Transfer History View */}
      {showTransferHistory && (
        <div className="transfer-items-history-section">
          <div className="transfer-items-history-header">
            <h3 className="transfer-items-section-title">
              <FiList className="transfer-items-title-icon" /> Transfer History
            </h3>
            
            <form onSubmit={handleTransferHistorySearch} className="transfer-items-history-search">
              <div className="transfer-items-history-search-input-container">
                <FiSearch className="transfer-items-history-search-icon" />
                <input
                  type="text"
                  placeholder="Search by Order ID"
                  value={transferHistorySearchTerm}
                  onChange={(e) => setTransferHistorySearchTerm(e.target.value)}
                  className="transfer-items-history-search-input"
                />
              </div>
              <button type="submit" className="transfer-items-history-search-button">Search</button>
              <button 
                type="button"
                onClick={() => {
                  setTransferHistorySearchTerm('');
                  loadTransferHistory();
                }} 
                className="transfer-items-history-refresh-button"
              >
                View All
              </button>
            </form>
          </div>
          
          {/* Filter options for department, date, etc. */}
          <div className="transfer-items-history-filters">
            <div className="transfer-items-history-filter">
              <label>Filter by Department:</label>
              <select
                value={transferHistoryFilter}
                onChange={(e) => setTransferHistoryFilter(e.target.value)}
                className="transfer-items-history-filter-select"
              >
                <option value="all">All Departments</option>
                <option value="Administration">Administration</option>
                <option value="Finance">Finance</option>
                <option value="Human Resources">Human Resources</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Operations">Operations</option>
                <option value="Production">Production</option>
                <option value="Research and Development">Research and Development</option>
                <option value="Sales and Marketing">Sales and Marketing</option>
              </select>
            </div>
            
            <button 
              onClick={() => generateTransferHistoryPDF(transferHistoryItems, transferHistoryFilter)}
              className="transfer-items-history-download-button"
              disabled={transferHistoryItems.length === 0 || transferHistoryLoading}
              title="Download PDF Report"
            >
              <FiDownload /> Export PDF
            </button>
          </div>
          
          {transferHistoryLoading ? (
            <div className="transfer-items-history-loading">Loading transfer history...</div>
          ) : transferHistoryItems.length === 0 ? (
            <div className="transfer-items-history-empty">No transfer history found</div>
          ) : (
            <div className="transfer-items-history-grid">
              {(() => {
                const orderGroups = transferHistoryItems.reduce((groups, item) => {
                  if (!groups[item.orderId]) {
                    groups[item.orderId] = [];
                  }
                  groups[item.orderId].push(item);
                  return groups;
                }, {});
                
                return Object.entries(orderGroups).map(([orderId, orderItems]) => {
                  const filteredOrderItems = orderItems.filter(item => {
                    if (transferHistoryFilter === 'all') return true;
                    
                    return item.departmentTransfer.transferHistory.some(
                      entry => entry.department === transferHistoryFilter
                    );
                  });
                  
                  if (filteredOrderItems.length === 0) return null;
                  
                  return (
                    <div key={orderId} className="transfer-items-history-order-group">
                      <div className="transfer-items-history-order-header">
                        <h3 className="transfer-items-history-order-title">Order: {orderId}</h3>
                        <span className="transfer-items-history-order-count">
                          {filteredOrderItems.length} {filteredOrderItems.length === 1 ? 'Item' : 'Items'}
                        </span>
                      </div>
                      
                      <div className="transfer-items-history-order-items">
                        {filteredOrderItems.map(item => {
                          const filteredHistory = transferHistoryFilter === 'all' 
                            ? item.departmentTransfer.transferHistory
                            : item.departmentTransfer.transferHistory.filter(
                                entry => entry.department === transferHistoryFilter
                              );
                          
                          if (filteredHistory.length === 0) return null;
                          
                          return (
                            <div key={item._id} className="transfer-items-history-card">
                              <div className="transfer-items-history-card-header">
                                <div className="transfer-items-history-card-title">
                                  <FiPackage className="transfer-items-history-card-icon" />
                                  <h4>{item.itemName}</h4>
                                </div>
                                <span className={`transfer-items-history-card-status status-${item.status}`}>
                                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                                </span>
                              </div>
                              
                              <div className="transfer-items-history-summary">
                                <div className="transfer-items-history-summary-item">
                                  <strong>Total Quantity:</strong> {getEffectiveQuantity(item)}
                                  {getEffectiveQuantity(item) !== item.quantity && (
                                    <span style={{color: '#6b7280', fontSize: '0.85rem', marginLeft: '4px'}}>
                                      (Expected: {item.quantity})
                                    </span>
                                  )}
                                </div>
                                <div className="transfer-items-history-summary-item">
                                  <strong>Stored Quantity:</strong> {getEffectiveStoredQuantity(item)}
                                </div>
                                <div className="transfer-items-history-summary-item">
                                  <strong>Transferred Quantity:</strong> {item.departmentTransfer.transferredQuantity || 0}
                                </div>
                                <div className="transfer-items-history-summary-item">
                                  <strong>Storage Location:</strong> {item.logisticsProcessing.storageLocation}
                                </div>
                              </div>
                              
                              <h5 className="transfer-items-history-transfers-title">
                                <FiList /> Transfer Records ({filteredHistory.length})
                              </h5>
                              
                              <div className="transfer-items-history-transfers">
                                {filteredHistory.map((entry, index) => (
                                  <div key={index} className="transfer-items-history-transfer">
                                    <div className="transfer-items-history-transfer-header">
                                      <span className="transfer-items-history-transfer-date">{formatDate(entry.date)}</span>
                                      <span className="transfer-items-history-transfer-quantity">{entry.quantity} items</span>
                                    </div>
                                    <div className="transfer-items-history-transfer-details">
                                      <div className="transfer-items-history-transfer-detail">
                                        <FiTruck className="transfer-items-history-detail-icon" />
                                        <span><strong>Department:</strong> {entry.department}</span>
                                      </div>
                                      <div className="transfer-items-history-transfer-detail">
                                        <FiUser className="transfer-items-history-detail-icon" />
                                        <span><strong>Recipient:</strong> {entry.recipientName}</span>
                                      </div>
                                      {entry.notes && (
                                        <div className="transfer-items-history-transfer-detail">
                                          <FiFileText className="transfer-items-history-detail-icon" />
                                          <span><strong>Notes:</strong> {entry.notes}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }).filter(Boolean)} 
                      </div>
                    </div>
                  );
                }).filter(Boolean); 
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default TransferItems;
