import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  FiList, FiSearch, FiPackage, FiRefreshCw, 
  FiCalendar, FiFileText, FiFilter, FiShield, FiDatabase,
  FiDownload, FiPrinter, FiTrash2, FiAlertTriangle, FiX
} from 'react-icons/fi';
import ExportDropdown from '../components/ExportDropdown';
import { searchItems, deleteItem } from '../utils/api';
import { updateWarrantyDate } from '../utils/warrantyApi';
import { showSuccess, showError, showInfo } from '../utils/notificationService';
import { getUserRole } from '../utils/authService';
import { generateItemHistoryPDF } from '../utils/pdfService';
import generateItemHistoryDocx from '../utils/wordService';
import './ItemHistory.css';

import { FiChevronDown } from 'react-icons/fi';

function ItemHistory() {
  const [historyItems, setHistoryItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [warrantyFilter, setWarrantyFilter] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [showWarrantyModal, setShowWarrantyModal] = useState(false);
  const [warrantyEditItem, setWarrantyEditItem] = useState(null);
  const [warrantyEditDate, setWarrantyEditDate] = useState('');
  const [warrantyEditLoading, setWarrantyEditLoading] = useState(false);
  
  const userRole = getUserRole();
  const isLogisticsOfficer = userRole === 'logistics';
  
  if (!isLogisticsOfficer) {
    showError("Access denied. This page is only accessible to logistics officers.");
    return <Navigate to="/" replace />;
  }

  const loadHistoryItems = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await searchItems();
      setHistoryItems(response.data);
      showSuccess(`Loaded ${response.data.length} orders`);
    } catch (err) {
      console.error('Error loading history items:', err);
      setError('Failed to load orders. Please try again.');
      showError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (!searchTerm.trim()) {
        await loadHistoryItems();
        return;
      }
      
      const response = await searchItems(searchTerm);
      setHistoryItems(response.data);
      if (response.data.length === 0) {
        showInfo("No orders found matching your search");
      } else {
        showSuccess(`Found ${response.data.length} orders`);
      }
    } catch (err) {
      console.error('Error searching history items:', err);
      setError('Search failed. Please try again.');
      showError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (item) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setItemToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    setDeleteLoading(true);
    try {
      await deleteItem(itemToDelete._id);
      setHistoryItems(historyItems.filter(item => item._id !== itemToDelete._id));
      showSuccess('Order successfully deleted from the system');
      setShowDeleteModal(false);
      setItemToDelete(null);
    } catch (err) {
      console.error('Error deleting item:', err);
      showError(err.message || 'Failed to delete order. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Function to format date
  const formatDate = (dateString, includeTime = true) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      ...(includeTime ? {
        hour: '2-digit',
        minute: '2-digit'
      } : {})
    });
  };

  useEffect(() => {
    loadHistoryItems();
  }, []);

  // Export to Word with user feedback
  const handleExportWord = async () => {
    if (filteredItems.length === 0) {
      showInfo('No items to export');
      return;
    }

    try {
      // show immediate feedback
      showInfo('Preparing Word document...');
      await generateItemHistoryDocx(filteredItems, statusFilter);
      showSuccess('Word document downloaded');
    } catch (err) {
      console.error('Word export failed:', err);
      showError('Failed to generate Word document. See console for details.');
    }
  };

  // Export PDF handler (wrap existing call so dropdown can use it)
  const handleExportPDF = () => {
    if (filteredItems.length === 0) {
      showInfo('No items to export');
      return;
    }
    try {
      generateItemHistoryPDF(filteredItems, statusFilter);
      showSuccess('PDF download started');
    } catch (err) {
      console.error('PDF export failed:', err);
      showError('Failed to generate PDF. See console for details.');
    }
  };

  // Helper: check warranty status
  const getWarrantyStatus = (item) => {
    if (!item.warrantyDate) return 'none';
    const today = new Date();
    const warranty = new Date(item.warrantyDate);
    const diffDays = Math.ceil((warranty - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'reached';
    if (diffDays <= 30) return 'approaching';
    return 'valid';
  };

  const filteredItems = historyItems.filter(item => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (warrantyFilter === 'reached' && getWarrantyStatus(item) !== 'reached') return false;
    if (warrantyFilter === 'approaching' && getWarrantyStatus(item) !== 'approaching') return false;
    if (warrantyFilter === 'valid' && getWarrantyStatus(item) !== 'valid') return false;
    if (warrantyFilter === 'none' && item.warrantyDate) return false;
    return true;
  });

  return (
    <div className="item-history-container">
      <div className="item-history-header">
        <h2 className="item-history-title">
          <FiDatabase className="item-history-title-icon" /> Orders History
        </h2>
        <p className="item-history-subtitle">
          View and track all items in the system
        </p>
      </div>
      
      {/* Error message */}
      {error && <div className="item-history-error-message">{error}</div>}
      
      {/* Search and filter section */}
      <div className="item-history-controls">
        <form onSubmit={handleSearch} className="item-history-search">
          <div className="item-history-search-input-container">
            <FiSearch className="item-history-search-icon" />
            <input
              type="text"
              placeholder="Search by Order ID or Item Name"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="item-history-search-input"
            />
          </div>
          <button type="submit" className="item-history-search-button">
            Search
          </button>
          <button 
            type="button"
            onClick={() => {
              setSearchTerm('');
              loadHistoryItems();
            }} 
            className="item-history-refresh-button"
          >
            <FiRefreshCw /> Refresh
          </button>
        </form>
        
        <div className="item-history-filters" style={{display: 'flex', gap: '16px', flexWrap: 'wrap'}}>
          <div className="item-history-filter">
            <label className="item-history-filter-label">
              <FiFilter /> Status:
            </label>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="item-history-filter-select"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="received">Security Checked</option>
              <option value="inspected">Quality Checked</option>
              <option value="stored">Stored</option>
              <option value="transferred">Transferred</option>
            </select>
          </div>
          <div className="item-history-filter">
            <label className="item-history-filter-label">
              <FiCalendar /> Warranty:
            </label>
            <select
              value={warrantyFilter}
              onChange={e => setWarrantyFilter(e.target.value)}
              className="item-history-filter-select"
            >
              <option value="all">All</option>
              <option value="reached">Warranty Reached</option>
              <option value="approaching">Warranty Approaching (≤30 days)</option>
              <option value="valid">Warranty Valid (&gt;30 days)</option>
              <option value="none">No Warranty Date</option>
            </select>
          </div>
          <div style={{ position: 'relative' }}>
            {/* Dropdown export button */}
            <ExportDropdown
              disabled={filteredItems.length === 0 || loading}
              onExportPdf={handleExportPDF}
              onExportWord={handleExportWord}
            />
          </div>
        </div>
      </div>
      
      {/* History content */}
      <div className="item-history-content">
        {loading ? (
          <div className="item-history-loading">
            <div className="item-history-spinner"></div>
            <p>Loading items...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="item-history-empty">
            <FiFileText className="item-history-empty-icon" />
            <p>No items found</p>
            {searchTerm && (
              <button 
                className="item-history-view-all-button"
                onClick={() => {
                  setSearchTerm('');
                  loadHistoryItems();
                }}
              >
                View All Orders
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="item-history-count">
              Showing {filteredItems.length} items
            </div>
            
            <div className="item-history-list">
              {filteredItems.map(item => (
                <div key={item._id} className="item-history-item">
                  <div className="item-history-item-header">
                    <div className="item-history-item-title">
                      <FiPackage className="item-history-item-icon" />
                      <h4>{item.itemName}</h4>
                    </div>
                    <span className={`item-history-item-status status-${item.status}`}>
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </span>
                  </div>
                  
                  <div className="item-history-item-details">
                    <div className="item-history-item-detail">
                      <strong>Order ID:</strong> {item.orderId}
                    </div>
                    <div className="item-history-item-detail">
                      <strong>Quantity:</strong> {
                        item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined 
                          ? item.securityCheck.receivedQuantity 
                          : item.quantity
                      }
                      {item.securityCheck && item.securityCheck.receivedQuantity !== null && item.securityCheck.receivedQuantity !== undefined && item.securityCheck.receivedQuantity !== item.quantity && (
                        <span style={{color: '#6b7280', fontSize: '0.85rem', marginLeft: '4px'}}>
                          (Expected: {item.quantity})
                        </span>
                      )}
                    </div>
                    <div className="item-history-item-detail">
                      <strong>Created:</strong> {formatDate(item.createdAt)}
                    </div>
                    <div className="item-history-item-detail">
                      <strong>Expected Delivery:</strong> {formatDate(item.expectedDeliveryDate)}
                    </div>
                    <div className="item-history-item-detail">
                      <strong>Warranty End Date:</strong> {item.warrantyDate ? formatDate(item.warrantyDate, false) : 'N/A'}
                      <button
                        className="item-history-edit-warranty-btn"
                        onClick={() => {
                          setWarrantyEditItem(item);
                          setWarrantyEditDate(item.warrantyDate ? item.warrantyDate.slice(0, 10) : '');
                          setShowWarrantyModal(true);
                        }}
                        title="Edit Warranty Date"
                      >
                        Edit
                      </button>
                    </div>

                    {item.supplierName && (
                      <div className="item-history-item-detail">
                        <strong>Supplier:</strong> {item.supplierName}
                      </div>
                    )}
                    
                    {/* Show status-specific details */}
                    {item.securityCheck && item.securityCheck.isReceived && (
                      <div className="item-history-item-detail">
                        <strong>Security Check:</strong> {formatDate(item.securityCheck.receivedDate)}
                      </div>
                    )}
                    {item.qualityCheck && item.qualityCheck.isInspected && (
                      <div className="item-history-item-detail">
                        <strong>Quality Check:</strong> {formatDate(item.qualityCheck.inspectionDate)}
                      </div>
                    )}
                    {item.logisticsProcessing && item.logisticsProcessing.isProcessed && (
                      <div className="item-history-item-detail">
                        <strong>Storage Location:</strong> {item.logisticsProcessing.storageLocation}
                      </div>
                    )}
                    {item.logisticsProcessing && item.logisticsProcessing.notes && (
                      <div className="item-history-item-detail">
                        <strong>Processing Notes:</strong> {item.logisticsProcessing.notes}
                      </div>
                    )}
                    {item.departmentTransfer && item.departmentTransfer.isTransferred && (
                      <div className="item-history-item-detail">
                        <strong>Transferred To:</strong> {
                          item.departmentTransfer.transferHistory && 
                          item.departmentTransfer.transferHistory.length > 0 ? 
                          item.departmentTransfer.transferHistory[0].department : 'Unknown Department'
                        } 
                        {item.departmentTransfer.transferDate && 
                          <span style={{color: '#6b7280', fontSize: '0.85rem', marginLeft: '4px'}}>
                            ({formatDate(item.departmentTransfer.transferDate)})
                          </span>
                        }
                      </div>
                    )}

                    {/* Additional transfer history information with styling */}
                    {item.status === 'transferred' && item.departmentTransfer && 
                     item.departmentTransfer.transferHistory && 
                     item.departmentTransfer.transferHistory.length > 0 && (
                      <div className="transfer-department-info">
                        <p><strong>Transferred to:</strong> {
                          item.departmentTransfer.transferHistory[item.departmentTransfer.transferHistory.length - 1].department
                        }</p>
                        <p className="transfer-date">on {formatDate(item.departmentTransfer.transferDate, true)}</p>
                        
                        {item.departmentTransfer.transferHistory.length > 1 && (
                          <p className="transfer-history-count">
                            <em>Item has been transferred {item.departmentTransfer.transferHistory.length} times</em>
                          </p>
                        )}
                      </div>
                    )}
                    
                    <div className="item-history-button-container">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(item);
                        }} 
                        className="item-history-delete-button"
                        title="Delete this order"
                      >
                        <FiTrash2 /> Delete Order
                      </button>
                    </div>
                  </div>
                  
                  {/* Status tracking */}
                  <div className="item-history-item-status-tracking">
                    <div className={`status-step ${item.status !== 'pending' ? 'completed' : 'current'}`}>
                      <div className="status-dot"></div>
                      <div className="status-label">Created</div>
                    </div>
                    <div className={`status-step ${item.securityCheck?.isReceived ? 'completed' : (item.status === 'pending' ? 'upcoming' : 'current')}`}>
                      <div className="status-dot"></div>
                      <div className="status-label">Security Check</div>
                    </div>
                    <div className={`status-step ${item.qualityCheck?.isInspected ? 'completed' : (item.status === 'pending' || !item.securityCheck?.isReceived ? 'upcoming' : 'current')}`}>
                      <div className="status-dot"></div>
                      <div className="status-label">Quality Check</div>
                    </div>
                    <div className={`status-step ${item.logisticsProcessing?.isProcessed ? 'completed' : (item.status === 'pending' || !item.qualityCheck?.isInspected ? 'upcoming' : 'current')}`}>
                      <div className="status-dot"></div>
                      <div className="status-label">Stored</div>
                    </div>
                    <div className={`status-step ${item.departmentTransfer?.isTransferred ? 'completed' : (item.status === 'transferred' ? 'current' : 'upcoming')}`}>
                      <div className="status-dot"></div>
                      <div className="status-label">Transferred</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Warranty Edit Modal */}
      {showWarrantyModal && (
        <div className="delete-modal-overlay">
          <div className="delete-modal warranty-modal">
            <div className="delete-modal-header warranty-modal-header">
              <FiCalendar className="delete-modal-icon" />
              <h3>Edit Warranty Date</h3>
              <button
                className="delete-modal-close-button"
                onClick={() => {
                  setShowWarrantyModal(false);
                  setWarrantyEditItem(null);
                  setWarrantyEditDate('');
                }}
              >
                <FiX />
              </button>
            </div>
            <div className="delete-modal-content">
              <p>Update the warranty end date for this item. This will help track warranty status and maintenance schedules.</p>
              
              {warrantyEditItem && (
                <div className="delete-modal-item-details">
                  <p><strong>Order ID:</strong> {warrantyEditItem.orderId}</p>
                  <p><strong>Item Name:</strong> {warrantyEditItem.itemName}</p>
                  <p><strong>Current Status:</strong> 
                    <span className={`warranty-status-badge ${getWarrantyStatus(warrantyEditItem)}`}>
                      {warrantyEditItem.warrantyDate ? formatDate(warrantyEditItem.warrantyDate, false) : 'No warranty date set'}
                    </span>
                  </p>
                </div>
              )}
              
              <div className="warranty-form-group">
                <label className="warranty-form-label">
                  <FiCalendar className="warranty-form-icon" />
                  New Warranty End Date:
                </label>
                <input
                  type="date"
                  value={warrantyEditDate}
                  onChange={e => setWarrantyEditDate(e.target.value)}
                  className="warranty-form-input"
                  min={new Date().toISOString().split('T')[0]} // Prevent past dates
                />
                {warrantyEditDate && (
                  <div className="warranty-preview">
                    <p className="warranty-preview-text">
                      New warranty will expire on: <strong>{formatDate(warrantyEditDate, false)}</strong>
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="delete-modal-actions">
              <button
                className="delete-modal-cancel-button"
                onClick={() => {
                  setShowWarrantyModal(false);
                  setWarrantyEditItem(null);
                  setWarrantyEditDate('');
                }}
                disabled={warrantyEditLoading}
              >
                Cancel
              </button>
              <button
                className="warranty-modal-save-button"
                onClick={async () => {
                  if (!warrantyEditItem || !warrantyEditDate) return;
                  setWarrantyEditLoading(true);
                  try {
                    await updateWarrantyDate(warrantyEditItem._id, warrantyEditDate);
                    showSuccess('Warranty date updated successfully');
                    setShowWarrantyModal(false);
                    setWarrantyEditItem(null);
                    setWarrantyEditDate('');
                    // Refresh items
                    await loadHistoryItems();
                  } catch (err) {
                    showError(err.message || 'Failed to update warranty date');
                  } finally {
                    setWarrantyEditLoading(false);
                  }
                }}
                disabled={warrantyEditLoading || !warrantyEditDate}
              >
                {warrantyEditLoading ? (
                  <>
                    <FiRefreshCw className="spinning-icon" /> 
                    Saving...
                  </>
                ) : (
                  <>
                    <FiCalendar />
                    Update Warranty
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="delete-modal-overlay">
          <div className="delete-modal">
            <div className="delete-modal-header">
              <FiAlertTriangle className="delete-modal-icon" />
              <h3>Confirm Order Deletion</h3>
              <button 
                className="delete-modal-close-button"
                onClick={handleCancelDelete}
              >
                <FiX />
              </button>
            </div>
            <div className="delete-modal-content">
              <p>Are you sure you want to delete this order from the system?</p>
              <p className="delete-modal-warning">
                <strong>Warning:</strong> This action cannot be undone. The order will be permanently removed from the database.
              </p>
              {itemToDelete && (
                <div className="delete-modal-item-details">
                  <p><strong>Order ID:</strong> {itemToDelete.orderId}</p>
                  <p><strong>Item Name:</strong> {itemToDelete.itemName}</p>
                  <p><strong>Status:</strong> {itemToDelete.status}</p>
                </div>
              )}
            </div>
            <div className="delete-modal-actions">
              <button 
                className="delete-modal-cancel-button"
                onClick={handleCancelDelete}
                disabled={deleteLoading}
              >
                Cancel
              </button>
              <button 
                className="delete-modal-confirm-button"
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Deleting...' : 'Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ItemHistory;