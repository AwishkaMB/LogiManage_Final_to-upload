import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  FiSearch, FiPackage, FiBox, FiCalendar, 
  FiClock, FiMap, FiList, FiX, FiFileText, FiDatabase,
  FiTrash2, FiAlertCircle
} from 'react-icons/fi';
import { searchItems, storePartialQuantity, removeDamagedOrder } from '../utils/api';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import './ManageItems.css';

function ManageItems() {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState([]);
  const [damagedItems, setDamagedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDamagedItems, setShowDamagedItems] = useState(false);
  const [removingItem, setRemovingItem] = useState(null);
  const [removingItemId, setRemovingItemId] = useState(null);

  // Ref for the form container
  const formRef = useRef(null);
  
  const [storageLocation, setStorageLocation] = useState('');
  const [processingNotes, setProcessingNotes] = useState('');
  const [warrantyDate, setWarrantyDate] = useState('');

  // Auto-search if orderId is present in query params (from notification link)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const orderId = params.get('orderId');
    if (orderId) {
      setSearchTerm(orderId);
      handleSearch({ preventDefault: () => {} });
    } else {
      loadItemsForProcessing();
    }
    // eslint-disable-next-line
  }, [location.search]);
  
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && showDamagedItems) {
        handleCloseDamagedItemsModal();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showDamagedItems]);
  
  useEffect(() => {
    console.log('Modal state changed:', showDamagedItems);
  }, [showDamagedItems]);

  // Function to open damaged items modal
  const handleOpenDamagedItemsModal = () => {
    console.log('Opening modal...');
    document.body.style.overflow = 'hidden'; 
    setShowDamagedItems(true);
  };
  
  // Function to close damaged items modal
  const handleCloseDamagedItemsModal = () => {
    document.body.style.overflow = ''; 
    setShowDamagedItems(false);
  };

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
      
      const storedResponse = await searchItems(searchTerm, 'stored');
      const transferredResponse = await searchItems(searchTerm, 'transferred');
      
      const allFoundItems = [...response.data, ...storedResponse.data, ...transferredResponse.data];
      
      const uniqueItems = allFoundItems.filter((item, index, self) => 
        index === self.findIndex(i => i._id === item._id)
      );
      
      const regularItems = [];
      const itemsWithDamage = [];
      
      uniqueItems.forEach(item => {
        const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
        const effectiveQuantity = item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
          ? item.securityCheck.receivedQuantity 
          : item.quantity;
        const usableQuantity = effectiveQuantity - damagedQuantity;
        
        if (usableQuantity > 0 && (item.status === 'approved' || item.status === 'received')) {
          regularItems.push(item);
        }
        
        if (damagedQuantity > 0 && !item.qualityCheck?.damagedItemRemoved) {
          itemsWithDamage.push(item);
        }
      });
      
      setItems(regularItems);
      setDamagedItems(itemsWithDamage);
      
      if (uniqueItems.length === 0) {
        setError('No orders found with that ID');
        showInfo('No orders found with that ID');
      } else {
        const orderGroups = uniqueItems.reduce((groups, item) => {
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

  const loadItemsForProcessing = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const approvedResponse = await searchItems('', 'approved');
      
      const receivedResponse = await searchItems('', 'received');
      
      const storedResponse = await searchItems('', 'stored');
      
      const transferredResponse = await searchItems('', 'transferred');
      
      const combinedItems = [...approvedResponse.data, ...receivedResponse.data];
      
      const allItemsWithPossibleDamage = [...combinedItems, ...storedResponse.data, ...transferredResponse.data];
    
      const regularItems = [];
      const itemsWithDamage = [];
      
      combinedItems.forEach(item => {
        const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
        const effectiveQuantity = item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
          ? item.securityCheck.receivedQuantity 
          : item.quantity;
        const usableQuantity = effectiveQuantity - damagedQuantity;
        
        if (usableQuantity > 0) {
          regularItems.push(item);
        }
      });
      
      allItemsWithPossibleDamage.forEach(item => {
        const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
        if (damagedQuantity > 0 && !item.qualityCheck?.damagedItemRemoved) {
          const existingDamagedItem = itemsWithDamage.find(dItem => dItem._id === item._id);
          if (!existingDamagedItem) {
            itemsWithDamage.push(item);
          }
        }
      });
      
      setItems(regularItems);
      setDamagedItems(itemsWithDamage);
      
      if (combinedItems.length === 0 && itemsWithDamage.length === 0) {
        setError('No items found');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading items for processing');
    } finally {
      setLoading(false);
    }
  };

  const loadApprovedItems = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setSelectedItem(null);

    try {
      const response = await searchItems('', 'approved');
      setItems(response.data);
      if (response.data.length === 0) {
        setError('No items ready for logistics processing');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading approved orders');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setStorageLocation(item.logisticsProcessing?.storageLocation || '');
    setProcessingNotes(item.logisticsProcessing?.notes || '');
    setWarrantyDate(item.warrantyDate ? item.warrantyDate.substring(0, 10) : '');
    setError('');
    setSuccessMessage('');
    // Scroll to form after a short delay to ensure render
    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  
  const handleStoreItems = async () => {
    if (!selectedItem) return;
    if (!storageLocation) {
      setError('Please provide a storage location');
      showError('Please provide a storage location');
      return;
    }
    setLoading(true);
    setError('');
    setSuccessMessage('');
    try {
      const effectiveQuantity = selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
        ? selectedItem.securityCheck.receivedQuantity 
        : selectedItem.quantity;
      const damagedQuantity = selectedItem.qualityCheck?.damagedQuantity || 0;
      const usableQuantity = effectiveQuantity - damagedQuantity;
      const remainingQuantity = usableQuantity - (selectedItem.logisticsProcessing?.storedQuantity || 0);
      if (remainingQuantity <= 0) {
        setError('All usable items from this order have already been stored');
        showError('All usable items from this order have already been stored');
        return;
      }
      const payload = {
        quantity: remainingQuantity,
        storageLocation,
        notes: processingNotes
      };
      if (warrantyDate) payload.warrantyDate = warrantyDate;
      const response = await storePartialQuantity(selectedItem._id, payload);
      const updatedItems = items.filter(item => item._id !== selectedItem._id);
      const hasDamage = selectedItem.qualityCheck?.damagedQuantity > 0;
      if (hasDamage) {
        const updatedDamagedItems = damagedItems.map(item => 
          item._id === selectedItem._id 
            ? { ...item, logisticsProcessing: { ...item.logisticsProcessing, storedQuantity: remainingQuantity + (item.logisticsProcessing?.storedQuantity || 0) }, warrantyDate }
            : item
        );
        setDamagedItems(updatedDamagedItems);
      }
      setItems(updatedItems);
      setSelectedItem(null);
      setSuccessMessage('Order items stored successfully!' + (hasDamage ? ' (Items with damage kept in damaged orders list for reference)' : ''));
      showSuccess('Order items stored successfully!');
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error storing items';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveDamagedOrder = async (itemId) => {
    try {
      setRemovingItemId(itemId);
      const response = await removeDamagedOrder(itemId);

      const updatedDamagedItems = damagedItems.filter(item => item._id !== itemId);
      setDamagedItems(updatedDamagedItems);
      
      showSuccess('Damaged order has been removed'); 

      if (updatedDamagedItems.length === 0) {
        handleCloseDamagedItemsModal();
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Error removing damaged order';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setRemovingItemId(null);
      setRemovingItem(null);
    }
  };

  const confirmRemoveDamagedOrder = (item) => {
    setRemovingItem(item);
  };

  const cancelRemoveDamagedOrder = () => {
    setRemovingItem(null);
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
    <div className="manage-items-container">
      <div className="manage-items-header">
        <h2 className="manage-items-title">
          <FiBox className="manage-items-title-icon" /> Manage Orders & Items
          <p className="manage-items-subtitle">
            Process and store items from orders that have been approved by quality control
          </p>
        </h2>
      </div>
      
      {/* Error and success messages */}
      {error && <div className="manage-items-error-message">{error}</div>}
      {successMessage && <div className="manage-items-success-message">{successMessage}</div>}
      
      {/* Search form */}
      <div className="manage-items-search-container">
        <form onSubmit={handleSearch} className="manage-items-search-form">
          <div className="manage-items-search-input-container">
            <FiSearch className="manage-items-search-icon" />
            <input
              type="text"
              placeholder="Search by Order ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="manage-items-search-input"
            />
          </div>
          <button type="submit" className="manage-items-search-button">Search</button>
        </form>
        <button 
          onClick={loadItemsForProcessing} 
          className="manage-items-secondary-button"
        >
          View All Orders For Processing
        </button>
        
        {/* Toggle button for damaged items */}
        {damagedItems.length > 0 && (
          <button 
            onClick={handleOpenDamagedItemsModal}
            className="manage-items-secondary-button"
            style={{
              marginLeft: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#4b5563',
              color: 'white',
            }}
          >
            <FiList />
            View Damaged Orders ({damagedItems.length})
          </button>
        )}
      </div>
      
      {/* Items list and processing form */}
      <div className="manage-items-content">
        {loading ? (
          <div className="manage-items-loading">Loading...</div>
        ) : (
          <div className="manage-items-list-container">
            <h3 className="manage-items-section-title">
              {items.length > 0 
                ? `${items.length} Orders Ready for Processing` 
                : `No Orders Ready for Processing`}
              {damagedItems.length > 0 && (
                <span style={{
                  color: '#ef4444', 
                  fontSize: '0.85rem', 
                  fontWeight: 'normal', 
                  marginLeft: '12px',
                  padding: '4px 8px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  ⚠️ {damagedItems.length} orders with damage
                </span>
              )}
            </h3>
            
            <div className="manage-items-list">
              {(() => {
                const orderGroups = items.reduce((groups, item) => {
                  if (!groups[item.orderId]) {
                    groups[item.orderId] = [];
                  }
                  groups[item.orderId].push(item);
                  return groups;
                }, {});
                
                return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                  <div key={orderId} className="manage-items-order-group">
                    <div className="manage-items-order-header">
                      <h4 className="manage-items-order-id">Order ID: {orderId}</h4>
                      <span className="manage-items-order-count">
                        {orderItems.length} {orderItems.length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    
                    {orderItems.map(item => (
                      <div 
                        key={item._id} 
                        className={`manage-items-item-card ${selectedItem?._id === item._id ? 'selected' : ''}`}
                        onClick={() => handleSelectItem(item)}
                      >
                        <div className="manage-items-item-header">
                          <div className="manage-items-item-title">
                            <FiPackage className="manage-items-item-icon" />
                            <h4>{item.itemName}</h4>
                          </div>
                          <span className={`manage-items-item-status status-${item.status}`}>
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </span>
                        </div>
                        
                        <div className="manage-items-item-details">
                          <div className="manage-items-item-detail">
                            <strong>Quantity:</strong> {item.quantity}
                            {item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined && (
                              <span className="manage-items-received-quantity">
                                {item.securityCheck.receivedQuantity !== item.quantity && (
                                  <> (Received: {item.securityCheck.receivedQuantity})</>
                                )}
                              </span>
                            )}
                          </div>
                          {item.qualityCheck && item.qualityCheck.isInspected && (
                            <>
                              <div className="manage-items-item-detail">
                                <strong>Inspected:</strong> {formatDate(item.qualityCheck.inspectionDate)}
                              </div>
                              <div className="manage-items-item-detail">
                                <strong>Quality Result:</strong> {item.qualityCheck.result}
                              </div>
                              {item.qualityCheck.damagedQuantity > 0 && (
                                <>
                                  <div className="manage-items-item-detail" style={{color: '#ef4444'}}>
                                    <strong>⚠️ Damaged:</strong> {item.qualityCheck.damagedQuantity} items
                                  </div>
                                  <div className="manage-items-item-detail" style={{color: '#059669'}}>
                                    <strong>✅ Usable:</strong> {
                                      (() => {
                                        const effectiveQuantity = item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
                                          ? item.securityCheck.receivedQuantity 
                                          : item.quantity;
                                        const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
                                        return effectiveQuantity - damagedQuantity;
                                      })()
                                    } items (can be stored & transferred)
                                  </div>
                                </>
                              )}
                            </>
                          )}
                          {item.securityCheck && item.securityCheck.isReceived && (
                            <div className="manage-items-item-detail">
                              <strong>Security Check:</strong> {formatDate(item.securityCheck.receivedDate)}
                            </div>
                          )}
                          {item.logisticsProcessing.storedQuantity > 0 && (
                            <div className="manage-items-item-detail">
                              <strong>Stored:</strong> {item.logisticsProcessing.storedQuantity} of {
                                item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
                                  ? item.securityCheck.receivedQuantity 
                                  : item.quantity
                              }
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
          <div className="manage-items-form-container" ref={formRef}>
            <div className="manage-items-form-header">
              <h3 className="manage-items-section-title">
                Process Item
              </h3>
              <button 
                className="manage-items-form-close"
                onClick={() => setSelectedItem(null)}
                title="Close form"
              >
                <FiX />
              </button>
            </div>
            
            <div className="manage-items-form">
              <div className="manage-items-form-details">
                <div className="manage-items-form-group">
                  <label>Order ID:</label>
                  <div className="manage-items-form-value">{selectedItem.orderId}</div>
                </div>
                
                <div className="manage-items-form-group">
                  <label>Item Name:</label>
                  <div className="manage-items-form-value">{selectedItem.itemName}</div>
                </div>
                
                <div className="manage-items-form-group">
                  <label>Quantity:</label>
                  <div className="manage-items-form-value">
                    {selectedItem.quantity}
                    {selectedItem.securityCheck && selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined && selectedItem.securityCheck.receivedQuantity !== selectedItem.quantity && (
                      <span className="manage-items-received-quantity"> (Received: {selectedItem.securityCheck.receivedQuantity})</span>
                    )}
                  </div>
                </div>
                <div className="manage-items-form-group">
                  <label htmlFor="warrantyDate">
                    <FiCalendar className="manage-items-input-icon" />
                    Warranty End Date
                  </label>
                  <input
                    type="date"
                    id="warrantyDate"
                    value={warrantyDate}
                    onChange={e => setWarrantyDate(e.target.value)}
                    className="manage-items-form-input"
                  />
                </div>
                
                {selectedItem.qualityCheck && selectedItem.qualityCheck.isInspected ? (
                  <>
                    <div className="manage-items-form-group">
                      <label>Inspection Date:</label>
                      <div className="manage-items-form-value">
                        {formatDate(selectedItem.qualityCheck.inspectionDate)}
                      </div>
                    </div>
                    
                    <div className="manage-items-form-group">
                      <label>Quality Result:</label>
                      <div className={`manage-items-form-value quality-result ${selectedItem.qualityCheck.result}`}>
                        {selectedItem.qualityCheck.result}
                      </div>
                    </div>
                    
                    {selectedItem.qualityCheck.damagedQuantity > 0 && (
                      <div className="manage-items-form-group">
                        <label>Damaged Items:</label>
                        <div className="manage-items-form-value" style={{color: '#dc2626', fontWeight: '500'}}>
                          {selectedItem.qualityCheck.damagedQuantity} damaged 
                          <span style={{color: '#6b7280', fontWeight: '400', marginLeft: '4px'}}>
                            (Usable: {(selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
                              ? selectedItem.securityCheck.receivedQuantity 
                              : selectedItem.quantity) - selectedItem.qualityCheck.damagedQuantity})
                          </span>
                        </div>
                      </div>
                    )}
                    
                    <div className="manage-items-form-group quality-notes-container">
                      <label>Quality Inspector Notes:</label>
                      <div className="manage-items-form-value quality-notes">
                        {selectedItem.qualityCheck.notes || 'No notes provided'}
                      </div>
                    </div>
                  </>
                ) : selectedItem.securityCheck && selectedItem.securityCheck.isReceived ? (
                  <>
                    <div className="manage-items-form-group">
                      <label>Security Check Date:</label>
                      <div className="manage-items-form-value">
                        {formatDate(selectedItem.securityCheck.receivedDate)}
                      </div>
                    </div>
                    
                    <div className="manage-items-form-group quality-notes-container">
                      <label>Security Officer Notes:</label>
                      <div className="manage-items-form-value quality-notes">
                        {selectedItem.securityCheck.notes || 'No notes provided'}
                      </div>
                    </div>
                  </>
                ) : null}
                
                {selectedItem.logisticsProcessing.storedQuantity > 0 && (
                  <div className="manage-items-form-group">
                    <label>Already Stored:</label>
                    <div className="manage-items-form-value">
                      {selectedItem.logisticsProcessing.storedQuantity} of {
                        (() => {
                          const effectiveQuantity = selectedItem.securityCheck.receivedQuantity !== null && selectedItem.securityCheck.receivedQuantity !== undefined 
                            ? selectedItem.securityCheck.receivedQuantity 
                            : selectedItem.quantity;
                          const damagedQuantity = selectedItem.qualityCheck?.damagedQuantity || 0;
                          return effectiveQuantity - damagedQuantity;
                        })()
                      } usable items
                      {selectedItem.qualityCheck?.damagedQuantity > 0 && (
                        <span style={{color: '#6b7280', fontSize: '0.85rem', marginLeft: '4px'}}>
                          ({selectedItem.qualityCheck.damagedQuantity} damaged)
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="manage-items-form-group">
                  <label htmlFor="storageLocation">
                    <FiMap className="manage-items-input-icon" />
                    Storage Location*
                  </label>
                  <input
                    type="text"
                    id="storageLocation"
                    value={storageLocation}
                    onChange={(e) => setStorageLocation(e.target.value)}
                    className="manage-items-form-input"
                    placeholder="Enter warehouse location (e.g., 'Warehouse A, Shelf B3')"
                    required
                  />
                </div>
                
                <div className="manage-items-form-group full-width">
                  <label htmlFor="processingNotes">
                    <FiFileText className="manage-items-input-icon" />
                    Processing Notes:
                  </label>
                  <textarea
                    id="processingNotes"
                    value={processingNotes}
                    onChange={(e) => setProcessingNotes(e.target.value)}
                    className="manage-items-form-textarea"
                    placeholder="Enter any notes about storage conditions, handling instructions, etc."
                  ></textarea>
                </div>
                
                <div className="manage-items-form-actions">
                  <div className="manage-items-timestamp-info">
                    <div className="manage-items-timestamp">
                      <FiCalendar className="timestamp-icon" />
                      <span>{new Date().toLocaleDateString()}</span>
                    </div>
                    <div className="manage-items-timestamp">
                      <FiClock className="timestamp-icon" />
                      <span>{new Date().toLocaleTimeString()}</span>
                    </div>
                    <div className="manage-items-timestamp">
                      <FiMap className="timestamp-icon" />
                      <span>Logistics Processing</span>
                    </div>
                  </div>
                  
                  <div className="manage-items-form-buttons">
                    <button 
                      onClick={handleStoreItems} 
                      className="manage-items-submit-button"
                      disabled={loading || !storageLocation}
                    >
                      <FiBox /> Store Items
                    </button>
                  </div>
                </div>
                
                {selectedItem.logisticsProcessing.storageHistory && 
                 selectedItem.logisticsProcessing.storageHistory.length > 0 && (
                  <div className="manage-items-history-section">
                    <h4 className="manage-items-history-title"><FiList /> Storage History</h4>
                    <div className="manage-items-history-list">
                      {selectedItem.logisticsProcessing.storageHistory.map((entry, index) => (
                        <div key={index} className="manage-items-history-item">
                          <div className="manage-items-history-header">
                            <span className="manage-items-history-date">{formatDate(entry.date)}</span>
                            <span className="manage-items-history-quantity">{entry.quantity} items</span>
                          </div>
                          <div className="manage-items-history-details">
                            <div className="manage-items-history-detail">
                              <strong>Location:</strong> {entry.location}
                            </div>
                            {entry.notes && (
                              <div className="manage-items-history-detail">
                                <strong>Notes:</strong> {entry.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Damaged Items Modal */}
      {showDamagedItems ? (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          animation: 'fadeIn 0.3s ease-out'
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleCloseDamagedItemsModal();
          }
        }}
        >
          <div className="modal-content" style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '1200px',
            maxHeight: '80vh',
            overflow: 'hidden',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            animation: 'slideUp 0.3s ease-out'
          }}>
            <div style={{
              backgroundColor: '#1e40af',
              color: 'white',
              padding: '16px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{
                margin: 0,
                fontSize: '1.25rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <FiDatabase /> Damaged Orders - Information Only ({damagedItems.length})
              </h3>
              <button
                onClick={handleCloseDamagedItemsModal}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  padding: '8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.3)'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.2)'}
              >
                <FiX size={20} />
              </button>
            </div>
            
            <div style={{
              padding: '20px 24px',
              maxHeight: 'calc(80vh - 100px)',
              overflowY: 'auto'
            }}>
              <div style={{
                color: '#6b7280', 
                fontSize: '0.9em', 
                marginBottom: '20px',
                padding: '12px 16px',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <FiAlertCircle size={18} color="#4b5563" />
                  <span style={{ fontWeight: 'bold', color: '#4b5563' }}>Manage Damaged Orders</span>
                </div>
                <p>These orders have usable portions that can be processed in the main list. This section shows damage details for reference and record keeping.</p>
                <p style={{ marginTop: '8px', color: '#ef4444' }}>You can now remove damaged orders that are no longer needed by clicking the "Remove" button.</p>
              </div>
              
              <div className="manage-items-list">
                {(() => {
                  const orderGroups = damagedItems.reduce((groups, item) => {
                    if (!groups[item.orderId]) {
                      groups[item.orderId] = [];
                    }
                    groups[item.orderId].push(item);
                    return groups;
                  }, {});
                  
                  return Object.entries(orderGroups).map(([orderId, orderItems]) => (
                    <div key={`damaged-${orderId}`} className="manage-items-order-group" style={{marginBottom: '16px'}}>
                      <div className="manage-items-order-header">
                        <h4 className="manage-items-order-id">Order ID: {orderId}</h4>
                        <span className="manage-items-order-count">
                          {orderItems.length} Damaged {orderItems.length === 1 ? 'Item' : 'Items'}
                        </span>
                      </div>
                      
                      {orderItems.map(item => (
                        <div 
                          key={`damaged-${item._id}`} 
                          className="manage-items-item-card"
                          style={{
                            backgroundColor: '#f9fafb',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            marginBottom: '8px',
                            padding: '16px',
                            position: 'relative',
                            overflow: 'hidden'
                          }}
                        >
                          <div className="manage-items-item-header">
                            <div className="manage-items-item-title">
                              <FiPackage className="manage-items-item-icon" />
                              <h4>{item.itemName}</h4>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span className={`manage-items-item-status status-${item.status}`}>
                                {item.status === 'stored' && 'Stored'}
                                {item.status === 'transferred' && 'Transferred'}
                                {(item.status !== 'stored' && item.status !== 'transferred') && 'Has Damage'}
                              </span>
                              {removingItem && removingItem._id === item._id ? (
                                <div style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  gap: '8px',
                                  backgroundColor: '#fee2e2',
                                  padding: '4px 8px',
                                  borderRadius: '4px'
                                }}>
                                  <span>Confirm removal?</span>
                                  <button
                                    onClick={() => handleRemoveDamagedOrder(item._id)}
                                    style={{
                                      backgroundColor: '#dc2626',
                                      color: 'white',
                                      border: 'none',
                                      padding: '4px 8px',
                                      borderRadius: '4px',
                                      cursor: 'pointer'
                                    }}
                                    disabled={removingItemId === item._id}
                                  >
                                    {removingItemId === item._id ? 'Removing...' : 'Yes'}
                                  </button>
                                  <button
                                    onClick={cancelRemoveDamagedOrder}
                                    style={{
                                      backgroundColor: '#6b7280',
                                      color: 'white',
                                      border: 'none',
                                      padding: '4px 8px',
                                      borderRadius: '4px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => confirmRemoveDamagedOrder(item)}
                                  style={{
                                    backgroundColor: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '0.8rem'
                                  }}
                                >
                                  <FiTrash2 /> Remove
                                </button>
                              )}
                            </div>
                          </div>
                          
                          <div className="manage-items-item-details">
                            <div className="manage-items-item-detail">
                              <strong>Total Received:</strong> {
                                item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
                                  ? item.securityCheck.receivedQuantity 
                                  : item.quantity
                              } items
                            </div>
                            <div className="manage-items-item-detail">
                              <strong>Damaged:</strong> {item.qualityCheck?.damagedQuantity || 0} items
                            </div>
                            <div className="manage-items-item-detail">
                              <strong>Usable:</strong> {
                                (() => {
                                  const effectiveQuantity = item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
                                    ? item.securityCheck.receivedQuantity 
                                    : item.quantity;
                                  const damagedQuantity = item.qualityCheck?.damagedQuantity || 0;
                                  return effectiveQuantity - damagedQuantity;
                                })()
                              } items
                            </div>
                            {item.logisticsProcessing.storedQuantity > 0 && (
                              <div className="manage-items-item-detail">
                                <strong>Stored:</strong> {item.logisticsProcessing.storedQuantity} items
                              </div>
                            )}
                            {item.departmentTransfer?.isTransferred && (
                              <div className="manage-items-item-detail">
                                <strong>Transferred to:</strong> {item.departmentTransfer.department}
                                <span> ({item.departmentTransfer.transferredQuantity || 'All usable'} items)</span>
                              </div>
                            )}
                            <div className="item-history-item-status-tracking" style={{
                              marginTop: '8px',
                              paddingTop: '8px',
                              borderTop: '1px solid #e5e7eb',
                              fontSize: '0.85rem',
                              color: '#6b7280'
                            }}>
                              {item.status === 'transferred' ? (
                                'Usable portions were transferred - damaged items remain for record keeping'
                              ) : (
                                'Usable portions are processed in the main list'
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ManageItems;
