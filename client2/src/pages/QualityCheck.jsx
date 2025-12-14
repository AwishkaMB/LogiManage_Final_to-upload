import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, FiPackage, FiBox, FiInfo, FiCalendar, 
  FiClock, FiCheckCircle, FiXCircle, FiAlertCircle, FiList,
  FiX, FiAlertTriangle
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { searchItems, updateQualityCheck } from '../utils/api';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './QualityCheck.css';

function QualityCheck() {
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  // Ref for the inspection form
  const formRef = useRef(null);

  const [inspectionResult, setInspectionResult] = useState('passed');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [damagedQuantity, setDamagedQuantity] = useState(0);

  useEffect(() => {
    loadItemsForInspection();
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
   
      const pendingItems = response.data.filter(item => item.status === 'received');
      setItems(pendingItems);
      
      if (pendingItems.length === 0) {
        setError('No pending orders found with that ID');
        showInfo('No pending orders found with that ID');
      } else {
        const orderGroups = pendingItems.reduce((groups, item) => {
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
            setSuccessMessage(`Found ${pendingItems.length} item(s) for your search`);
          }
        });
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error searching for items';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const loadItemsForInspection = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems('', 'received');
      
      setItems(response.data);
      if (response.data.length === 0) {
        setError('No orders ready for quality inspection');
        showInfo('No orders ready for quality inspection');
      } else {
        setSuccessMessage(`${response.data.length} items ready for quality inspection`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error loading items for inspection';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setInspectionResult('passed'); 
    setInspectionNotes(item.qualityCheck?.notes || '');
    setDamagedQuantity(item.qualityCheck?.damagedQuantity || 0);
    setError('');
    setSuccessMessage('');
    // Scroll to form after a short delay to ensure render
    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  
  const handleCloseForm = () => {
    setSelectedItem(null);
    setInspectionResult('passed');
    setInspectionNotes('');
    setDamagedQuantity(0);
  };
  
  const handleInspectionSubmit = async () => {
    if (!selectedItem) return;

    const effectiveQuantity = selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
      ? selectedItem.securityCheck.receivedQuantity 
      : selectedItem.quantity;

    if (damagedQuantity < 0) {
      setError('Damaged quantity cannot be negative');
      showError('Damaged quantity cannot be negative');
      return;
    }

    if (damagedQuantity > effectiveQuantity) {
      setError(`Damaged quantity cannot exceed total quantity (${effectiveQuantity})`);
      showError(`Damaged quantity cannot exceed total quantity (${effectiveQuantity})`);
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      await updateQualityCheck(selectedItem._id, {
        isInspected: true,
        result: inspectionResult,
        damagedQuantity: damagedQuantity,
        notes: inspectionNotes
      });
      
      const updatedItems = items.filter(item => item._id !== selectedItem._id);
      
      setItems(updatedItems);
      setSelectedItem(null);
      
      const resultMessage = inspectionResult === 'passed' 
        ? 'Item passed quality inspection!' 
        : inspectionResult === 'failed'
          ? 'Item failed quality inspection.' 
          : 'Item conditionally passed quality inspection.';
      
      setSuccessMessage(resultMessage);
      showSuccess(resultMessage);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error updating quality check';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="quality-check-container">
      <div className="quality-check-header">
        <h2 className="quality-check-title">
          <FiCheckCircle className="quality-check-title-icon" /> Quality Inspection
        </h2>
        <p className="quality-check-subtitle">
          Inspect Orders that have been received by security
        </p>
      </div>
      
      {/* messages */}
      {error && <div className="quality-check-error-message">{error}</div>}
      {successMessage && <div className="quality-check-success-message">{successMessage}</div>}
      
      {/* Search form */}
      <div className="quality-check-search-container">
        <form onSubmit={handleSearch} className="quality-check-search-form">
          <div className="quality-check-search-input-container">
            <FiSearch className="quality-check-search-icon" />
            <input
              type="text"
              placeholder="Search by Order ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="quality-check-search-input"
            />
          </div>
          <button type="submit" className="quality-check-search-button">Search</button>
        </form>
        <button 
          onClick={loadItemsForInspection} 
          className="quality-check-secondary-button"
        >
          View All Oders For Inspection
        </button>
      </div>
      
      {/* inspection form */}
      <div className="quality-check-content">
        {loading ? (
          <div className="quality-check-loading">Loading...</div>
        ) : (
          <div className="quality-check-list-container">
            <h3 className="quality-check-section-title">
              {items.length > 0 
                ? `${items.length} Items Ready for Inspection` 
                : `No Orders Ready for Inspection`}
            </h3>
            
            <div className="quality-check-list">
              {(() => {
                const orderGroups = items.reduce((groups, item) => {
                  if (!groups[item.orderId]) {
                    groups[item.orderId] = [];
                  }
                  groups[item.orderId].push(item);
                  return groups;
                }, {});
                
                return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                  <div key={orderId} className="quality-check-order-group">
                    <div className="quality-check-order-header">
                      <h4 className="quality-check-order-id">Order ID: {orderId}</h4>
                      <span className="quality-check-order-count">
                        {orderItems.length} {orderItems.length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    
                    {orderItems.map(item => (
                      <div 
                        key={item._id} 
                        className={`quality-check-item-card ${selectedItem?._id === item._id ? 'selected' : ''}`}
                        onClick={() => handleSelectItem(item)}
                      >
                        <div className="quality-check-item-header">
                          <div className="quality-check-item-title">
                            <FiPackage className="quality-check-item-icon" />
                            <h4>{item.itemName}</h4>
                          </div>
                          <span className={`quality-check-item-status status-${item.status}`}>
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </span>
                        </div>
                        
                        <div className="quality-check-item-details">
                          <div className="quality-check-item-detail">
                            <strong>Quantity:</strong> {item.quantity}
                            {item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined && item.securityCheck.receivedQuantity !== item.quantity && (
                              <span style={{color: '#dc2626', fontWeight: '500', fontSize: '0.85rem'}}> (Received: {item.securityCheck.receivedQuantity})</span>
                            )}
                          </div>
                          {item.securityCheck && item.securityCheck.isReceived && (
                            <>
                              <div className="quality-check-item-detail">
                                <strong>Received by Security:</strong> {formatDate(item.securityCheck.receivedDate)}
                              </div>
                              {item.securityCheck.notes && (
                                <div className="quality-check-item-detail">
                                  <strong>Security Notes:</strong> {item.securityCheck.notes}
                                </div>
                              )}
                            </>
                          )}
                          {item.description && (
                            <div className="quality-check-item-detail">
                              <strong>Description:</strong> {item.description}
                            </div>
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
        
        {/* Selected item form */}
        {selectedItem && (
          <div className="quality-check-form" ref={formRef}>
            <div className="quality-check-form-header">
              <h3 className="quality-check-section-title">Inspect Item</h3>
              <button 
                className="quality-check-close-button"
                onClick={handleCloseForm}
                title="Close form"
              >
                <FiX />
              </button>
            </div>
            
            <div className="quality-check-form-content" style={{ padding: '1.5rem' }}>
              <div className="quality-check-form-details">
                <div className="quality-check-form-group">
                  <label>Order ID:</label>
                  <div className="quality-check-form-value">{selectedItem.orderId}</div>
                </div>
                
                <div className="quality-check-form-group">
                  <label>Item Name:</label>
                  <div className="quality-check-form-value">{selectedItem.itemName}</div>
                </div>
                
                <div className="quality-check-form-group">
                  <label>Quantity:</label>
                  <div className="quality-check-form-value">
                    {selectedItem.quantity}
                    {selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined && selectedItem.securityCheck.receivedQuantity !== selectedItem.quantity && (
                      <span style={{color: '#dc2626', fontWeight: '500', fontSize: '0.9rem'}}> (Received: {selectedItem.securityCheck.receivedQuantity})</span>
                    )}
                  </div>
                </div>
                
                {selectedItem.securityCheck && selectedItem.securityCheck.isReceived && (
                  <>
                    <div className="quality-check-form-group">
                      <label>Received Date:</label>
                      <div className="quality-check-form-value">
                        {formatDate(selectedItem.securityCheck.receivedDate)}
                      </div>
                    </div>
                    
                    {selectedItem.securityCheck.notes && (
                      <div className="quality-check-form-group security-notes-container">
                        <label>Security Officer Notes:</label>
                        <div className="quality-check-form-value security-notes">
                          {selectedItem.securityCheck.notes}
                        </div>
                      </div>
                    )}
                  </>
                )}
                
                {selectedItem.description && (
                  <div className="quality-check-form-group description-container">
                    <label>Item Description:</label>
                    <div className="quality-check-form-value description">
                      {selectedItem.description}
                    </div>
                  </div>
                )}
                
                <div className="quality-check-form-group">
                  <label>Inspection Result:</label>
                  <div className="quality-check-radio-group">
                    <div 
                      className={`quality-check-radio-option ${inspectionResult === 'passed' ? 'selected' : ''}`}
                      onClick={() => setInspectionResult('passed')}
                    >
                      <FiCheckCircle className="radio-icon passed" />
                      <span>Passed</span>
                    </div>
                    <div 
                      className={`quality-check-radio-option ${inspectionResult === 'conditional' ? 'selected' : ''}`}
                      onClick={() => setInspectionResult('conditional')}
                    >
                      <FiAlertCircle className="radio-icon conditional" />
                      <span>Conditional</span>
                    </div>
                    <div 
                      className={`quality-check-radio-option ${inspectionResult === 'failed' ? 'selected' : ''}`}
                      onClick={() => setInspectionResult('failed')}
                    >
                      <FiXCircle className="radio-icon failed" />
                      <span>Failed</span>
                    </div>
                  </div>
                </div>
                
                <div className="quality-check-form-group">
                  <label htmlFor="damagedQuantity">
                    <FiAlertTriangle className="quality-check-input-icon" />
                    Damaged Items:
                  </label>
                  <div className="quality-check-quantity-input-container">
                    <input
                      type="number"
                      id="damagedQuantity"
                      value={damagedQuantity}
                      onChange={(e) => setDamagedQuantity(parseInt(e.target.value) || 0)}
                      className="quality-check-form-input"
                      min="0"
                      max={selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
                        ? selectedItem.securityCheck.receivedQuantity 
                        : selectedItem.quantity}
                    />
                    <div className="quality-check-quantity-controls">
                      <button 
                        type="button" 
                        className="quality-check-quantity-btn" 
                        onClick={() => setDamagedQuantity(prev => Math.max(0, prev - 1))}
                        disabled={damagedQuantity <= 0}
                      >
                        -
                      </button>
                      <button 
                        type="button" 
                        className="quality-check-quantity-btn" 
                        onClick={() => {
                          const maxQuantity = selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
                            ? selectedItem.securityCheck.receivedQuantity 
                            : selectedItem.quantity;
                          setDamagedQuantity(prev => Math.min(maxQuantity, prev + 1));
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  {damagedQuantity > 0 && (
                    <div className="quality-check-input-helper alert">
                      <FiAlertTriangle className="quality-check-helper-icon" />
                      <span>{damagedQuantity} item(s) will be marked as damaged and cannot be stored or transferred</span>
                    </div>
                  )}
                </div>
                
                <div className="quality-check-form-group full-width">
                  <label htmlFor="inspectionNotes">
                    <FiInfo className="quality-check-input-icon" />
                    Inspection Notes:
                  </label>
                  <textarea
                    id="inspectionNotes"
                    value={inspectionNotes}
                    onChange={(e) => setInspectionNotes(e.target.value)}
                    className="quality-check-form-textarea"
                    placeholder="Enter detailed notes about the inspection results, condition of items, etc."
                  ></textarea>
                </div>
                
                <div className="quality-check-form-actions">
                  <div className="quality-check-timestamp-info">
                    <div className="quality-check-timestamp">
                      <FiCalendar className="timestamp-icon" />
                      <span>{new Date().toLocaleDateString()}</span>
                    </div>
                    <div className="quality-check-timestamp">
                      <FiClock className="timestamp-icon" />
                      <span>{new Date().toLocaleTimeString()}</span>
                    </div>
                    <div className="quality-check-timestamp">
                      <FiCheckCircle className="timestamp-icon" />
                      <span>Quality Inspection</span>
                    </div>
                  </div>
                  
                  <div className="quality-check-form-buttons">
                    <button 
                      onClick={handleInspectionSubmit} 
                      className="quality-check-submit-button"
                      disabled={loading}
                    >
                      <FiCheckCircle /> Complete Inspection
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default QualityCheck;
