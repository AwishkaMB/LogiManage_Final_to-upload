import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, FiPackage, FiList, FiInfo, FiCalendar, 
  FiClock, FiCheckCircle, FiXCircle, FiAlertCircle, FiArrowLeft,
  FiX, FiDatabase
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { searchItems } from '../utils/api';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './InspectionHistory.css';

function InspectionHistory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [inspectedItems, setInspectedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  // Ref for the details panel
  const detailsRef = useRef(null);

  useEffect(() => {
    loadInspectionHistory();
  }, []);

  // Function to search for items by order ID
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
  
      const historyItems = response.data.filter(item => 
        ['inspected', 'approved', 'rejected'].includes(item.status) &&
        item.qualityCheck && item.qualityCheck.isInspected
      );
      
      setInspectedItems(historyItems);
      
      if (historyItems.length === 0) {
        setError('No inspection history found with that order ID');
        showInfo('No inspection history found with that order ID');
      } else {
        showItemsFoundMessage(historyItems);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error searching for items';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };
  
  const showItemsFoundMessage = (items) => {
    const orderGroups = items.reduce((groups, item) => {
      if (!groups[item.orderId]) {
        groups[item.orderId] = [];
      }
      groups[item.orderId].push(item);
      return groups;
    }, {});
    
    Object.keys(orderGroups).forEach(orderId => {
      if (orderGroups[orderId].length > 1) {
        const message = `Found ${orderGroups[orderId].length} items for order ${orderId}`;
        setSuccessMessage(message);
        showSuccess(message);
      } else {
        setSuccessMessage(`Found ${items.length} item(s) for your search`);
      }
    });
  };

  const loadInspectionHistory = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const inspectedResponse = await searchItems('', 'inspected');
      const approvedResponse = await searchItems('', 'approved');
      const rejectedResponse = await searchItems('', 'rejected');
      
      const allInspectedItems = [
        ...inspectedResponse.data,
        ...approvedResponse.data,
        ...rejectedResponse.data
      ];
      
      allInspectedItems.sort((a, b) => {
        return new Date(b.qualityCheck.inspectionDate) - new Date(a.qualityCheck.inspectionDate);
      });
      
      setInspectedItems(allInspectedItems);
      
      if (allInspectedItems.length === 0) {
        setError('No inspection history found');
        showInfo('No inspection history found');
      } else {
        setSuccessMessage(`Found ${allInspectedItems.length} inspected orders`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error loading inspection history';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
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

  // Function to format date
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

  const getResultIcon = (result) => {
    switch(result) {
      case 'passed':
        return <FiCheckCircle className="icon-passed" />;
      case 'failed':
        return <FiXCircle className="icon-failed" />;
      case 'conditional':
        return <FiAlertCircle className="icon-conditional" />;
      default:
        return <FiInfo />;
    }
  };

  return (
    <div className="inspection-history-container">
      <div className="inspection-history-header">
        <h2 className="inspection-history-title">
          <FiDatabase className="inspection-history-title-icon" /> Inspection History
        </h2>
        <p className="inspection-history-subtitle">
          View past quality inspections and their results
        </p>
      </div>
      
      {/* Error and success messages */}
      {error && <div className="inspection-history-error-message">{error}</div>}
      {successMessage && <div className="inspection-history-success-message">{successMessage}</div>}
      
      {/* Search form */}
      <div className="inspection-history-search-container">
        <form onSubmit={handleSearch} className="inspection-history-search-form">
          <div className="inspection-history-search-input-container">
            <FiSearch className="inspection-history-search-icon" />
            <input
              type="text"
              placeholder="Search by Order ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="inspection-history-search-input"
            />
          </div>
          <button type="submit" className="inspection-history-search-button">Search</button>
        </form>
        <button 
          onClick={loadInspectionHistory} 
          className="inspection-history-secondary-button"
        >
          View All Inspection History
        </button>
      </div>
      
      {/* Items list and details */}
      <div className="inspection-history-content">
        {/* Items list */}
        {loading ? (
          <div className="inspection-history-loading">Loading...</div>
        ) : (
          <div className="inspection-history-list-container">
            <h3 className="inspection-history-section-title">
              {inspectedItems.length > 0 
                ? `${inspectedItems.length} Inspected Orders` 
                : `No Inspection History Found`}
            </h3>
            
            <div className="inspection-history-list">
              {(() => {
                const orderGroups = inspectedItems.reduce((groups, item) => {
                  if (!groups[item.orderId]) {
                    groups[item.orderId] = [];
                  }
                  groups[item.orderId].push(item);
                  return groups;
                }, {});
         
                return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                  <div key={orderId} className="inspection-history-order-group">
                    <div className="inspection-history-order-header">
                      <h4 className="inspection-history-order-id">Order ID: {orderId}</h4>
                      <span className="inspection-history-order-count">
                        {orderItems.length} {orderItems.length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    
                    {orderItems.map(item => (
                      <div 
                        key={item._id} 
                        className={`inspection-history-item-card ${selectedItem?._id === item._id ? 'selected' : ''}`}
                        onClick={() => handleSelectItem(item)}
                      >
                        <div className="inspection-history-item-header">
                          <div className="inspection-history-item-title">
                            <FiPackage className="inspection-history-item-icon" />
                            <h4>{item.itemName}</h4>
                          </div>
                          <span className={`inspection-history-item-status status-${item.status}`}>
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </span>
                        </div>
                        
                        <div className="inspection-history-item-details">
                          <div className="inspection-history-item-detail">
                            <strong>Quantity:</strong> {item.quantity}
                          </div>
                          {item.qualityCheck && item.qualityCheck.isInspected && (
                            <>
                              <div className="inspection-history-item-detail">
                                <strong>Inspection Date:</strong> {formatDate(item.qualityCheck.inspectionDate)}
                              </div>
                              <div className="inspection-history-item-detail">
                                <strong>Result:</strong> 
                                <span className={`inspection-result-badge ${item.qualityCheck.result}`}>
                                  {getResultIcon(item.qualityCheck.result)}
                                  {item.qualityCheck.result.charAt(0).toUpperCase() + item.qualityCheck.result.slice(1)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ));
              })()}
            </div>
          </div>
        )}
        
        {/* Selected item details */}
        {selectedItem && (
          <div className="inspection-history-details" ref={detailsRef}>
            <div className="inspection-history-details-header">
              <h3 className="inspection-history-section-title">
                Inspection Details
              </h3>
              <button 
                className="inspection-history-close-button"
                onClick={handleCloseDetails}
                title="Close details"
              >
                <FiX />
              </button>
            </div>
            
            <div className="inspection-history-details-content" style={{ padding: '1.5rem' }}>
              <div className="inspection-history-detail-group">
                <h4 className="inspection-history-detail-title">Item Information</h4>
                <div className="inspection-history-detail-row">
                  <label>Order ID:</label>
                  <div className="inspection-history-detail-value">{selectedItem.orderId}</div>
                </div>
                
                <div className="inspection-history-detail-row">
                  <label>Item Name:</label>
                  <div className="inspection-history-detail-value">{selectedItem.itemName}</div>
                </div>
                
                <div className="inspection-history-detail-row">
                  <label>Quantity:</label>
                  <div className="inspection-history-detail-value">{selectedItem.quantity}</div>
                </div>
                
                {selectedItem.description && (
                  <div className="inspection-history-detail-row">
                    <label>Description:</label>
                    <div className="inspection-history-detail-value description">
                      {selectedItem.description}
                    </div>
                  </div>
                )}
              </div>
              
              {selectedItem.securityCheck && selectedItem.securityCheck.isReceived && (
                <div className="inspection-history-detail-group">
                  <h4 className="inspection-history-detail-title">Security Check</h4>
                  <div className="inspection-history-detail-row">
                    <label>Received Date:</label>
                    <div className="inspection-history-detail-value">
                      {formatDate(selectedItem.securityCheck.receivedDate)}
                    </div>
                  </div>
                  
                  {selectedItem.securityCheck.receivedBy && (
                    <div className="inspection-history-detail-row">
                      <label>Received By:</label>
                      <div className="inspection-history-detail-value">
                        {selectedItem.securityCheck.receivedBy.name || 'Unknown'}
                      </div>
                    </div>
                  )}
                  
                  {selectedItem.securityCheck.notes && (
                    <div className="inspection-history-detail-row">
                      <label>Security Notes:</label>
                      <div className="inspection-history-detail-value notes">
                        {selectedItem.securityCheck.notes}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {selectedItem.qualityCheck && selectedItem.qualityCheck.isInspected && (
                <div className="inspection-history-detail-group">
                  <h4 className="inspection-history-detail-title">Quality Inspection</h4>
                  <div className="inspection-history-detail-row">
                    <label>Inspection Date:</label>
                    <div className="inspection-history-detail-value">
                      {formatDate(selectedItem.qualityCheck.inspectionDate)}
                    </div>
                  </div>
                  
                  <div className="inspection-history-detail-row">
                    <label>Result:</label>
                    <div className={`inspection-history-detail-value result-${selectedItem.qualityCheck.result}`}>
                      {getResultIcon(selectedItem.qualityCheck.result)}
                      {selectedItem.qualityCheck.result.charAt(0).toUpperCase() + selectedItem.qualityCheck.result.slice(1)}
                    </div>
                  </div>
                  
                  {selectedItem.qualityCheck.inspectedBy && (
                    <div className="inspection-history-detail-row">
                      <label>Inspected By:</label>
                      <div className="inspection-history-detail-value">
                        {selectedItem.qualityCheck.inspectedBy.name || 'Unknown'}
                        {selectedItem.qualityCheck.inspectedBy.email ? ` (${selectedItem.qualityCheck.inspectedBy.email})` : ''}
                      </div>
                    </div>
                  )}
                  
                  {selectedItem.qualityCheck.notes && (
                    <div className="inspection-history-detail-row">
                      <label>Inspection Notes:</label>
                      <div className="inspection-history-detail-value notes">
                        {selectedItem.qualityCheck.notes}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className="inspection-history-detail-group">
                <h4 className="inspection-history-detail-title">Current Status</h4>
                <div className="inspection-history-detail-row">
                  <label>Status:</label>
                  <div className={`inspection-history-detail-value status-${selectedItem.status}`}>
                    {selectedItem.status.charAt(0).toUpperCase() + selectedItem.status.slice(1)}
                  </div>
                </div>
                
                {selectedItem.logisticsProcessing && selectedItem.logisticsProcessing.isProcessed && (
                  <>
                    <div className="inspection-history-detail-row">
                      <label>Processed by Logistics:</label>
                      <div className="inspection-history-detail-value">
                        {formatDate(selectedItem.logisticsProcessing.processedDate)}
                      </div>
                    </div>
                    
                    {selectedItem.logisticsProcessing.storageLocation && (
                      <div className="inspection-history-detail-row">
                        <label>Storage Location:</label>
                        <div className="inspection-history-detail-value">
                          {selectedItem.logisticsProcessing.storageLocation}
                        </div>
                      </div>
                    )}
                  </>
                )}
                
                {selectedItem.departmentTransfer && selectedItem.departmentTransfer.isTransferred && (
                  <>
                    <div className="inspection-history-detail-row">
                      <label>Transferred to Department:</label>
                      <div className="inspection-history-detail-value">
                        {selectedItem.departmentTransfer.transferHistory && 
                         selectedItem.departmentTransfer.transferHistory.length > 0 ? 
                         selectedItem.departmentTransfer.transferHistory[0].department : 'Unknown'}
                      </div>
                    </div>
                    
                    <div className="inspection-history-detail-row">
                      <label>Transfer Date:</label>
                      <div className="inspection-history-detail-value">
                        {formatDate(selectedItem.departmentTransfer.transferDate)}
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              <div className="inspection-history-timestamp">
                <div className="inspection-history-timestamp-item">
                  <FiCalendar className="timestamp-icon" />
                  <span>Created: {formatDate(selectedItem.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default InspectionHistory;
