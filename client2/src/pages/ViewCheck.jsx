


import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, FiPackage, FiTruck, FiCheckCircle, FiAlertCircle, 
  FiCalendar, FiClock, FiFileText, FiClipboard, FiUser,
  FiArrowDown, FiArrowUp, FiShield, FiX, FiInfo
} from 'react-icons/fi';
import { searchItems, updateSecurityCheck } from '../utils/api';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './ViewCheck.css';

function ViewCheck() {  
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [historyViewedThisSession, setHistoryViewedThisSession] = useState(false);

  // Ref for the details panel
  const detailsRef = useRef(null);

  useEffect(() => {
    const historyViewedFlag = localStorage.getItem('historyViewedThisSession');
    
    setShowHistory(true);
    setHistoryViewedThisSession(true);
    localStorage.setItem('historyViewedThisSession', 'true');
    loadHistoryItems();
  }, []);
  

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setError('Please enter an order ID to search');
      showError('Please enter an order ID to search');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems(searchTerm);
      
      if (response.data && response.data.length > 0) {
        setSelectedItem(response.data[0]);
        setSuccessMessage('Order found successfully');
        showSuccess('Order found successfully');
      } else {
        setError('No order found with the provided ID');
        showInfo('No order found with the provided ID');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error searching for order';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryItems = async () => {
    setHistoryLoading(true);
    setError('');
    
    try {
      const response = await searchItems();
      
      const checkedItems = response.data.filter(item => 
        item.securityCheck && 
        item.securityCheck.isReceived && 
        item.securityCheck.receivedBy
      );
      
      checkedItems.sort((a, b) => {
        return new Date(b.securityCheck.receivedDate) - new Date(a.securityCheck.receivedDate);
      });
      
      setHistoryItems(checkedItems);
      setShowHistory(true);
      
      if (checkedItems.length === 0) {
        setError('No security-checked orders found in history');
        showInfo('No security-checked orders found in history');
      } else {
        setSuccessMessage(`Found ${checkedItems.length} security-checked items`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error loading history';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleHistorySearch = async (e) => {
    e.preventDefault();
    
    if (!historySearchTerm.trim()) {
      loadHistoryItems();
      return;
    }
    
    setHistoryLoading(true);
    setError('');
    
    try {
      const response = await searchItems(historySearchTerm);
      
      const checkedItems = response.data.filter(item => 
        item.securityCheck && 
        item.securityCheck.isReceived && 
        item.securityCheck.receivedBy
      );
      
      checkedItems.sort((a, b) => {
        return new Date(b.securityCheck.receivedDate) - new Date(a.securityCheck.receivedDate);
      });
      
      setHistoryItems(checkedItems);
      
      if (checkedItems.length === 0) {
        setError(`No security-checked orders found with ID: ${historySearchTerm}`);
        showInfo(`No security-checked orders found with ID: ${historySearchTerm}`);
      } else {
        setSuccessMessage(`Found ${checkedItems.length} security-checked items for order ID: ${historySearchTerm}`);
        showSuccess(`Found ${checkedItems.length} items`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error searching history';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setHistoryLoading(false);
    }
  };
  
  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setError('');
    setSuccessMessage('');
    // Scroll to details after a short delay to ensure render
    setTimeout(() => {
      if (detailsRef.current) {
        detailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  
  const handleCloseDetails = () => {
    setSelectedItem(null);
  };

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

  return (
    <div className="security-check-container">
      <div className="security-check-header">
        <h2 className="security-check-title">
          <FiShield className="security-check-title-icon" /> Security Check Verification
        </h2>
        <p className="security-check-subtitle">
          Verify and track the receipt of incoming orders and shipments
        </p>
      </div>
      
      {/* Error and success messages */}
      {error && <div className="security-check-error-message">{error}</div>}
      {successMessage && <div className="security-check-success-message">{successMessage}</div>}
      
      {/* Search form */}
      <div className="security-check-search-container">
        <form onSubmit={handleSearch} className="security-check-search-form">
          <div className="security-check-search-input-container">
            <FiSearch className="security-check-search-icon" />
            <input
              type="text"
              placeholder="Enter Order ID to search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="security-check-search-input"
            />
          </div>
          <button 
            type="submit" 
            className="security-check-search-button"
            disabled={loading}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
        <button 
          onClick={loadHistoryItems} 
          className="security-check-secondary-button"
        >
          View All
        </button>
      </div>
      
      {/* Main content */}
      <div className="security-check-content">
        {showHistory && (
          <div className="security-check-list-container">
            <div className="security-check-list-header">
              <h3 className="security-check-section-title">
                {historyItems.length > 0 
                  ? `${historyItems.length} Security Checked Items` 
                  : `No Security Check History Found`}
              </h3>
            </div>
            
            {historyLoading ? (
              <div className="security-check-loading">Loading security check history...</div>
            ) : historyItems.length === 0 ? (
              <div className="security-check-empty">No security check history found</div>
            ) : (
              <div className="security-check-list">
                {(() => {
                  const orderGroups = historyItems.reduce((groups, item) => {
                    if (!groups[item.orderId]) {
                      groups[item.orderId] = [];
                    }
                    groups[item.orderId].push(item);
                    return groups;
                  }, {});
                  
                  return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                    <div key={orderId} className="security-check-order-group">
                      <div className="security-check-order-header">
                        <h4 className="security-check-order-id">Order ID: {orderId}</h4>
                        <span className="security-check-order-count">
                          {orderItems.length} {orderItems.length === 1 ? 'Item' : 'Items'}
                        </span>
                      </div>
                      
                      {orderItems.map(item => (
                        <div 
                          key={item._id} 
                          className={`security-check-item-card ${selectedItem?._id === item._id ? 'selected' : ''}`}
                          onClick={() => handleSelectItem(item)}
                        >
                          <div className="security-check-item-header">
                            <div className="security-check-item-title">
                              <FiPackage className="security-check-item-icon" />
                              <h4>{item.itemName}</h4>
                            </div>
                            <span className={`security-check-item-status status-${item.status}`}>
                              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                            </span>
                          </div>
                          
                          <div className="security-check-item-details">
                            <div className="security-check-item-detail">
                              <strong>Quantity:</strong> {item.quantity}
                              {item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined && item.securityCheck.receivedQuantity !== item.quantity && (
                                <span style={{color: '#dc2626', fontWeight: '500', fontSize: '0.85rem'}}> (Received: {item.securityCheck.receivedQuantity})</span>
                              )}
                            </div>
                            <div className="security-check-item-detail">
                              <strong>Expected Delivery:</strong> {formatDate(item.expectedDeliveryDate)}
                            </div>
                            <div className="security-check-item-detail">
                              <strong>Checked On:</strong> {formatDate(item.securityCheck.receivedDate)}
                            </div>
                            <div className="security-check-item-detail">
                              <strong>Checked By:</strong> {typeof item.securityCheck.receivedBy === 'object' 
                                ? item.securityCheck.receivedBy.name || JSON.stringify(item.securityCheck.receivedBy) 
                                : item.securityCheck.receivedBy}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ));
                })()}
              </div>
            )}
          </div>
        )}
        
        {/* Selected item details */}
        {selectedItem && (
          <div className="security-check-details" ref={detailsRef}>
            <div className="security-check-details-header">
              <h3 className="security-check-section-title">
                Security Check Details
              </h3>
              <button 
                className="security-check-close-button"
                onClick={handleCloseDetails}
                title="Close details"
              >
                <FiX />
              </button>
            </div>
            
            <div className="security-check-details-content">
              <div className="security-check-detail-group">
                <h4 className="security-check-detail-title">Item Information</h4>
                <div className="security-check-detail-row">
                  <label>Order ID:</label>
                  <div className="security-check-detail-value">{selectedItem.orderId}</div>
                </div>
                
                <div className="security-check-detail-row">
                  <label>Item Name:</label>
                  <div className="security-check-detail-value">{selectedItem.itemName}</div>
                </div>
                
                <div className="security-check-detail-row">
                  <label>Quantity:</label>
                  <div className="security-check-detail-value">
                    {selectedItem.quantity}
                    {selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined && selectedItem.securityCheck.receivedQuantity !== selectedItem.quantity && (
                      <span style={{color: '#dc2626', fontWeight: '500', marginLeft: '8px'}}>
                        (Received: {selectedItem.securityCheck.receivedQuantity})
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="security-check-detail-row">
                  <label>Expected Delivery:</label>
                  <div className="security-check-detail-value">{formatDate(selectedItem.expectedDeliveryDate)}</div>
                </div>
                
                {selectedItem.description && (
                  <div className="security-check-detail-row">
                    <label>Description:</label>
                    <div className="security-check-detail-value description">
                      {selectedItem.description}
                    </div>
                  </div>
                )}
                
                {selectedItem.supplierName && (
                  <div className="security-check-detail-row">
                    <label>Supplier:</label>
                    <div className="security-check-detail-value">{selectedItem.supplierName}</div>
                  </div>
                )}
              </div>
              
              {selectedItem.securityCheck && selectedItem.securityCheck.isReceived ? (
                <div className="security-check-detail-group">
                  <h4 className="security-check-detail-title">Security Check Information</h4>
                  <div className="security-check-detail-row">
                    <label>Status:</label>
                    <div className="security-check-detail-value">
                      <span className="security-check-badge">
                        <FiCheckCircle className="security-check-badge-icon" /> Received
                      </span>
                    </div>
                  </div>
                  
                  <div className="security-check-detail-row">
                    <label>Received Date:</label>
                    <div className="security-check-detail-value">
                      {formatDate(selectedItem.securityCheck.receivedDate)}
                    </div>
                  </div>
                  
                  <div className="security-check-detail-row">
                    <label>Received By:</label>
                    <div className="security-check-detail-value">
                      {typeof selectedItem.securityCheck.receivedBy === 'object' 
                        ? selectedItem.securityCheck.receivedBy.name || JSON.stringify(selectedItem.securityCheck.receivedBy)
                        : selectedItem.securityCheck.receivedBy}
                    </div>
                  </div>
                  
                  {selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined && (
                    <div className="security-check-detail-row">
                      <label>Quantity Received:</label>
                      <div className="security-check-detail-value">
                        {selectedItem.securityCheck.receivedQuantity} 
                        {selectedItem.securityCheck.receivedQuantity !== selectedItem.quantity && (
                          <span style={{color: '#dc2626', fontWeight: '500', marginLeft: '8px'}}>
                            (Expected: {selectedItem.quantity})
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {selectedItem.securityCheck.notes && (
                    <div className="security-check-detail-row">
                      <label>Security Notes:</label>
                      <div className="security-check-detail-value notes">
                        {selectedItem.securityCheck.notes}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="security-check-detail-group">
                  <h4 className="security-check-detail-title">Security Check Status</h4>
                  <div className="security-check-detail-row">
                    <label>Status:</label>
                    <div className="security-check-detail-value">
                      <span className="security-check-badge pending">
                        <FiAlertCircle className="security-check-badge-icon" /> Pending Reception
                      </span>
                    </div>
                  </div>
                  
                  <div className="security-check-form-placeholder">
                    <p>This item has not been verified by security yet.</p>
                    <p>A security check form would appear here for staff to complete.</p>
                  </div>
                </div>
              )}
              
              {/* Current status and additional processing information */}
              <div className="security-check-detail-group">
                <h4 className="security-check-detail-title">Current Item Status</h4>
                <div className="security-check-detail-row">
                  <label>Status:</label>
                  <div className={`security-check-detail-value status-${selectedItem.status}`}>
                    {selectedItem.status.charAt(0).toUpperCase() + selectedItem.status.slice(1)}
                  </div>
                </div>
                
                {selectedItem.logisticsProcessing && selectedItem.logisticsProcessing.isProcessed && (
                  <>
                    <div className="security-check-detail-row">
                      <label>Processed by Logistics:</label>
                      <div className="security-check-detail-value">
                        {formatDate(selectedItem.logisticsProcessing.processedDate)}
                      </div>
                    </div>
                    
                    {selectedItem.logisticsProcessing.storageLocation && (
                      <div className="security-check-detail-row">
                        <label>Storage Location:</label>
                        <div className="security-check-detail-value">
                          {selectedItem.logisticsProcessing.storageLocation}
                        </div>
                      </div>
                    )}
                  </>
                )}
                
                {selectedItem.qualityCheck && selectedItem.qualityCheck.isInspected && (
                  <>
                    <div className="security-check-detail-row">
                      <label>Quality Check:</label>
                      <div className={`security-check-detail-value result-${selectedItem.qualityCheck.result}`}>
                        {selectedItem.qualityCheck.result.charAt(0).toUpperCase() + selectedItem.qualityCheck.result.slice(1)}
                        {' '}({formatDate(selectedItem.qualityCheck.inspectionDate)})
                      </div>
                    </div>
                  </>
                )}
                
                {selectedItem.departmentTransfer && selectedItem.departmentTransfer.isTransferred && (
                  <>
                    <div className="security-check-detail-row">
                      <label>Transferred to:</label>
                      <div className="security-check-detail-value">
                        {selectedItem.departmentTransfer.transferHistory && 
                         selectedItem.departmentTransfer.transferHistory.length > 0 ? 
                         selectedItem.departmentTransfer.transferHistory[0].department : 'Unknown'}
                      </div>
                    </div>
                    
                    <div className="security-check-detail-row">
                      <label>Transfer Date:</label>
                      <div className="security-check-detail-value">
                        {formatDate(selectedItem.departmentTransfer.transferDate)}
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              <div className="security-check-timestamp">
                <div className="security-check-timestamp-item">
                  <FiCalendar className="timestamp-icon" />
                  <span>Created: {formatDate(selectedItem.createdAt)}</span>
                </div>
                
                {selectedItem.updatedAt && (
                  <div className="security-check-timestamp-item">
                    <FiClock className="timestamp-icon" />
                    <span>Last Updated: {formatDate(selectedItem.updatedAt)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ViewCheck;
