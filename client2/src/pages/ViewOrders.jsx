import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, FiPackage, FiTruck, FiCheckCircle, FiAlertCircle, 
  FiCalendar, FiClock, FiFileText, FiClipboard, FiUser,
  FiArrowDown, FiArrowUp, FiShield, FiX
} from 'react-icons/fi';
import { searchItems, updateSecurityCheck } from '../utils/api';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './ViewOrders.css';

function ViewOrders() {
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  // Ref for the details form
  const formRef = useRef(null);
  
  const [truckInfo, setTruckInfo] = useState('');
  const [driverName, setDriverName] = useState('');
  const [itemCondition, setItemCondition] = useState('good');
  const [quantityReceived, setQuantityReceived] = useState(0);
  const [discrepancies, setDiscrepancies] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadPendingItems();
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
      setItems(response.data);
      if (response.data.length === 0) {
        setError('No orders found with that ID');
        showInfo('No orders found with that ID');
      } else {
        const orderGroups = response.data.reduce((groups, item) => {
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
            showSuccess('Order found successfully');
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

  const loadPendingItems = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems('', 'pending');
      setItems(response.data);
      if (response.data.length === 0) {
        setError('No pending orders found');
        showInfo('No pending orders found');
      } else {
        const message = `Found ${response.data.length} pending orders`;
        setSuccessMessage(message);
        showSuccess(message);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error loading pending orders';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setQuantityReceived(item.quantity); 
    setItemCondition('good');
    setDiscrepancies(false);
    setNotes('');
    setTruckInfo('');
    setDriverName('');
    setError('');
    setSuccessMessage('');
    // Scroll to form after a short delay to ensure render
    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleSecurityCheckSubmit = async () => {
    if (!selectedItem) return;

    if (!truckInfo) {
      setError('Please enter truck information');
      showError('Please enter truck information');
      return;
    }

    if (!driverName) {
      setError('Please enter driver name');
      showError('Please enter driver name');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    const isReceived = true;
    const securityNotes = `
Truck Info: ${truckInfo}
Driver: ${driverName}
Condition: ${itemCondition}
Quantity Received: ${quantityReceived} of ${selectedItem.quantity} expected
${discrepancies ? 'Discrepancies reported' : 'No discrepancies'}
Notes: ${notes}
    `.trim();

    try {
      await updateSecurityCheck(selectedItem._id, {
        isReceived,
        receivedQuantity: quantityReceived,
        notes: securityNotes
      });

      const updatedItems = items.filter(item => item._id !== selectedItem._id);
      
      setItems(updatedItems);
      setSelectedItem(null);
      const successMsg = 'Order checked and received successfully!';
      setSuccessMessage(successMsg);
      showSuccess(successMsg);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error updating security check';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="security-check-container">
      <div className="security-check-header">
        <h2 className="security-check-title">
          <FiTruck className="security-check-title-icon" /> Security Gate Check
        </h2>
        <p className="security-check-subtitle">
          View incoming orders from logistics and verify items as they arrive at the gate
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
          onClick={loadPendingItems} 
          className="security-check-secondary-button"
        >
          View All Pending
        </button>
      </div>
      
      {/* Main content */}
      <div className="security-check-content">
        <div className="security-check-list-container">
          <div className="security-check-list-header">
            <h3 className="security-check-section-title">
              {items.length > 0 
                ? `${items.length} Pending Orders` 
                : `No Pending Orders Found`}
            </h3>
          </div>
          
          {loading ? (
            <div className="security-check-loading">Loading pending orders...</div>
          ) : items.length === 0 ? (
            <div className="security-check-empty">No pending orders found</div>
          ) : (
            <div className="security-check-list">
              {(() => {
                const orderGroups = items.reduce((groups, item) => {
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
                            <strong>Quantity:</strong> {item.quantity} items
                          </div>
                          <div className="security-check-item-detail">
                            <strong>Expected Delivery:</strong> {formatDate(item.expectedDeliveryDate)}
                          </div>
                          <div className="security-check-item-detail">
                            <strong>Supplier:</strong> {item.supplierName || 'N/A'}
                          </div>
                          {item.description && (
                            <div className="security-check-item-detail">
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
          )}
        </div>
        
        {selectedItem && (
          <div className="view-orders-form-container" ref={formRef}>
            <div className="view-orders-form-header">
              <h3 className="view-orders-form-title">
                Security Check Form
              </h3>
              <button 
                className="view-orders-form-close" 
                onClick={() => setSelectedItem(null)}
              >
                &times;
              </button>
            </div>
            
            <div className="view-orders-form-content">
              <div className="view-orders-item-preview">
                <div className="view-orders-item-preview-header">
                  <FiPackage className="view-orders-item-preview-icon" />
                  <h4>{selectedItem.itemName}</h4>
                </div>
                
                <div className="view-orders-details-grid">
                  <div className="view-orders-detail-group">
                    <label>Order ID</label>
                    <div className="view-orders-detail-value">{selectedItem.orderId}</div>
                  </div>
                  
                  <div className="view-orders-detail-group">
                    <label>Expected Quantity</label>
                    <div className="view-orders-detail-value">{selectedItem.quantity}</div>
                  </div>
                  
                  <div className="view-orders-detail-group">
                    <label>Expected Delivery</label>
                    <div className="view-orders-detail-value">{formatDate(selectedItem.expectedDeliveryDate)}</div>
                  </div>
                  
                  <div className="view-orders-detail-group">
                    <label>Supplier</label>
                    <div className="view-orders-detail-value">{selectedItem.supplierName || 'N/A'}</div>
                  </div>
                  
                  {selectedItem.description && (
                    <div className="view-orders-detail-group full-width">
                      <label>Description</label>
                      <div className="view-orders-detail-value">{selectedItem.description}</div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="view-orders-form-steps">
                <div className="view-orders-form-step">
                  <div className="view-orders-form-step-number">1</div>
                  <h5 className="view-orders-form-step-title">Delivery Information</h5>
                  
                  <div className="view-orders-form-group">
                    <label htmlFor="truckInfo">
                      <FiTruck className="view-orders-input-icon" />
                      Truck Information*
                    </label>
                    <input
                      type="text"
                      id="truckInfo"
                      value={truckInfo}
                      onChange={(e) => setTruckInfo(e.target.value)}
                      className="view-orders-form-input"
                      placeholder="Enter truck registration number or description"
                      required
                    />
                  </div>
                  
                  <div className="view-orders-form-group">
                    <label htmlFor="driverName">
                      <FiUser className="view-orders-input-icon" />
                      Driver Name*
                    </label>
                    <input
                      type="text"
                      id="driverName"
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      className="view-orders-form-input"
                      placeholder="Enter driver's name"
                      required
                    />
                  </div>
                </div>
                
                <div className="view-orders-form-step">
                  <div className="view-orders-form-step-number">2</div>
                  <h5 className="view-orders-form-step-title">Order Verification</h5>
                  
                  <div className="view-orders-form-group">
                    <label htmlFor="quantityReceived">
                      <FiClipboard className="view-orders-input-icon" />
                      Quantity Received*
                    </label>
                    <div className="view-orders-quantity-input-container">
                      <input
                        type="number"
                        id="quantityReceived"
                        value={quantityReceived}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          setQuantityReceived(value);
                          if (value !== selectedItem.quantity) {
                            setDiscrepancies(true);
                          }
                        }}
                        className="view-orders-form-input"
                        min="0"
                        max={selectedItem.quantity * 2} 
                        required
                      />
                      <div className="view-orders-quantity-controls">
                        <button 
                          type="button" 
                          className="view-orders-quantity-btn" 
                          onClick={() => setQuantityReceived(prev => Math.max(0, prev - 1))}
                          disabled={quantityReceived <= 0}
                        >
                          -
                        </button>
                        <button 
                          type="button" 
                          className="view-orders-quantity-btn" 
                          onClick={() => setQuantityReceived(prev => prev + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    {quantityReceived !== selectedItem.quantity && (
                      <div className="view-orders-input-helper alert">
                        <FiAlertCircle className="view-orders-helper-icon" />
                        <span>Quantity received doesn't match expected quantity ({selectedItem.quantity})</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="view-orders-form-group">
                    <label htmlFor="itemCondition">
                      <FiCheckCircle className="view-orders-input-icon" />
                      Item Condition
                    </label>
                    <select
                      id="itemCondition"
                      value={itemCondition}
                      onChange={(e) => setItemCondition(e.target.value)}
                      className="view-orders-form-select"
                    >
                      <option value="good">Good condition</option>
                      <option value="damaged">Damaged</option>
                      <option value="partial">Partially damaged</option>
                      <option value="incorrect">Incorrect items</option>
                    </select>
                  </div>
                  
                  <div className="view-orders-form-group signature-container">
                    <label className="view-orders-checkbox-label">
                      <input
                        type="checkbox"
                        checked={discrepancies}
                        onChange={(e) => setDiscrepancies(e.target.checked)}
                        className="view-orders-form-checkbox"
                      />
                      <span>There are discrepancies with this order</span>
                    </label>
                  </div>
                </div>
                
                <div className="view-orders-form-step">
                  <div className="view-orders-form-step-number">3</div>
                  <h5 className="view-orders-form-step-title">Additional Notes</h5>
                  
                  <div className="view-orders-form-group full-width">
                    <label htmlFor="notes">
                      <FiFileText className="view-orders-input-icon" />
                      Security Check Notes:
                    </label>
                    <textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="view-orders-form-textarea"
                      placeholder="Enter any additional notes about the delivery, condition of items, discrepancies, etc."
                    ></textarea>
                  </div>
                </div>
              </div>
              
              <div className="view-orders-form-actions">
                <div className="view-orders-timestamp-info">
                  <div className="view-orders-timestamp">
                    <FiCalendar className="view-orders-timestamp-icon" />
                    <span>{new Date().toLocaleDateString()}</span>
                  </div>
                  <div className="view-orders-timestamp">
                    <FiClock className="view-orders-timestamp-icon" />
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>
                
                <div className="view-orders-form-buttons">
                  <button 
                    onClick={handleSecurityCheckSubmit} 
                    className="view-orders-submit-button"
                    disabled={loading || !truckInfo || !driverName}
                  >
                    <FiCheckCircle /> Complete Security Check
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ViewOrders;