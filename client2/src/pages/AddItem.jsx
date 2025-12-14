import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiPlus, FiCalendar, FiPackage, 
  FiTruck, FiFileText, FiUser, FiPhone,
  FiList, FiDatabase, FiArrowRight,
  FiTrash, FiSave, FiAlertCircle
} from 'react-icons/fi';
import { createIncomingItemsBatch } from '../utils/api';
import { showSuccess, showError } from '../utils/notificationService';
import './AddItem.css';

function AddItem() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [orderInfo, setOrderInfo] = useState({
    orderId: '',
    expectedDeliveryDate: '',
    supplierName: '',
    supplierContacts: ''
  });
  
  const [orderItems, setOrderItems] = useState([
    {
      itemName: '',
      quantity: 1,
      description: '',
      warrantyDate: ''
    }
  ]);
  
  // Validation 
  const [validationErrors, setValidationErrors] = useState({
    orderId: '',
    expectedDeliveryDate: '',
    supplierName: '',
    supplierContact: '',
    items: []
  });
  
  const [formTouched, setFormTouched] = useState({
    orderId: false,
    expectedDeliveryDate: false,
    supplierName: false,
    supplierContact: false,
    items: []
  });

  useEffect(() => {
    setValidationErrors(prev => ({
      ...prev,
      items: Array(orderItems.length).fill({ itemName: '', quantity: '', description: '' })
    }));
    
    setFormTouched(prev => ({
      ...prev,
      items: Array(orderItems.length).fill({ itemName: false, quantity: false, description: false })
    }));
  }, [orderItems.length]);
  
  // Validation functions

  
  const validateOrderId = (orderId) => {
    if (!orderId || orderId.trim() === '') {
      return 'Order ID is required';
    }
    return '';
  };
  
  const validateDate = (date) => {
    if (date) {
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        return 'Expected delivery date cannot be in the past';
      }
    }
    return '';
  };
  
  const validateSupplierName = (name) => {
    if (name && name.trim().length < 3) {
      return 'Supplier name should be at least 3 characters';
    }
    return '';
  };
  
  const validateSupplierContact = (contact) => {
    if (contact && contact.trim() !== '') {
      const digits = contact.replace(/[^\d]/g, '');
      if (digits.length !== 10) {
        return 'Supplier contact must be exactly 10 digits';
      }
    }
    return '';
  };
  
  const validateItemName = (name) => {
    if (!name || name.trim() === '') {
      return 'Item name is required';
    }
    return '';
  };
  
  const validateQuantity = (quantity) => {
    if (!quantity) {
      return 'Quantity is required';
    } else if (isNaN(quantity) || quantity < 1) {
      return 'Quantity must be at least 1';
    }
    return '';
  };
  
  const handleBlur = (field) => {
    setFormTouched(prev => ({
      ...prev,
      [field]: true
    }));
    
    let newErrors = { ...validationErrors };
    
    switch (field) {
      case 'orderId':
        newErrors.orderId = validateOrderId(orderInfo.orderId);
        break;
      case 'expectedDeliveryDate':
        newErrors.expectedDeliveryDate = validateDate(orderInfo.expectedDeliveryDate);
        break;
      case 'supplierName':
        newErrors.supplierName = validateSupplierName(orderInfo.supplierName);
        break;
      case 'supplierContact':
        newErrors.supplierContact = validateSupplierContact(orderInfo.supplierContact);
        break;
      default:
        break;
    }
    
    setValidationErrors(newErrors);
  };

  const handleItemBlur = (index, field) => {
    const newTouched = [...formTouched.items];
    newTouched[index] = { 
      ...newTouched[index], 
      [field]: true 
    };
    
    setFormTouched(prev => ({
      ...prev,
      items: newTouched
    }));
    
    const newErrors = [...validationErrors.items];
    
    switch (field) {
      case 'itemName':
        newErrors[index] = { 
          ...newErrors[index], 
          itemName: validateItemName(orderItems[index].itemName) 
        };
        break;
      case 'quantity':
        newErrors[index] = { 
          ...newErrors[index], 
          quantity: validateQuantity(orderItems[index].quantity) 
        };
        break;
      default:
        break;
    }
    
    setValidationErrors(prev => ({
      ...prev,
      items: newErrors
    }));
  };
  
  // Validate the entire form
  const validateForm = () => {
    const orderErrors = {
      orderId: validateOrderId(orderInfo.orderId),
      expectedDeliveryDate: validateDate(orderInfo.expectedDeliveryDate),
      supplierName: validateSupplierName(orderInfo.supplierName),
      supplierContact: validateSupplierContact(orderInfo.supplierContact)
    };
    
    const itemsErrors = orderItems.map(item => ({
      itemName: validateItemName(item.itemName),
      quantity: validateQuantity(item.quantity),
      description: ''
    }));
    
    setValidationErrors({
      ...orderErrors,
      items: itemsErrors
    });
    
    setFormTouched({
      orderId: true,
      expectedDeliveryDate: true,
      supplierName: true,
      supplierContact: true,
      items: orderItems.map(() => ({ 
        itemName: true, 
        quantity: true, 
        description: true 
      }))
    });
    
    const hasOrderErrors = Object.values(orderErrors).some(error => error !== '');
    const hasItemErrors = itemsErrors.some(item => 
      Object.values(item).some(error => error !== '')
    );
    
    return !hasOrderErrors && !hasItemErrors;
  };
  
  const handleOrderInfoChange = (e) => {
    const { name, value } = e.target;
    setOrderInfo({
      ...orderInfo,
      [name]: value
    });
 
    if (formTouched[name]) {
      let newErrors = { ...validationErrors };
      
      switch (name) {
        case 'orderId':
          newErrors.orderId = validateOrderId(value);
          break;
        case 'expectedDeliveryDate':
          newErrors.expectedDeliveryDate = validateDate(value);
          break;
        case 'supplierName':
          newErrors.supplierName = validateSupplierName(value);
          break;
        case 'supplierContact':
          newErrors.supplierContact = validateSupplierContact(value);
          break;
        default:
          break;
      }
      
      setValidationErrors(newErrors);
    }
  };
  
  const handleItemChange = (index, e) => {
    const { name, value } = e.target;
    const updatedItems = [...orderItems];
    const processedValue = name === 'quantity' ? parseInt(value) || '' : value;
    
    updatedItems[index] = {
      ...updatedItems[index],
      [name]: processedValue
    };
    setOrderItems(updatedItems);
    
    if (formTouched.items[index] && formTouched.items[index][name]) {
      const newErrors = [...validationErrors.items];
      
      switch (name) {
        case 'itemName':
          newErrors[index] = { 
            ...newErrors[index], 
            itemName: validateItemName(processedValue) 
          };
          break;
        case 'quantity':
          newErrors[index] = { 
            ...newErrors[index], 
            quantity: validateQuantity(processedValue) 
          };
          break;
        default:
          break;
      }
      
      setValidationErrors(prev => ({
        ...prev,
        items: newErrors
      }));
    }
  };
  
  const addItemToOrder = () => {
    setOrderItems([
      ...orderItems,
      { itemName: '', quantity: 1, description: '', warrantyDate: '' }
    ]);
  };
  
  const removeItemFromOrder = (index) => {
    if (orderItems.length === 1) {
      setOrderItems([{ itemName: '', quantity: 1, description: '', warrantyDate: '' }]);
      return;
    }
    const updatedItems = [...orderItems];
    updatedItems.splice(index, 1);
    setOrderItems(updatedItems);
  };
  
  const handleCreateItems = async (e) => {
    e.preventDefault();
    
    setError('');
    setSuccessMessage('');
  
    if (!validateForm()) {
      setError('Please fix the validation errors before submitting');
      showError('Please fix the validation errors before submitting');
      return;
    }
  
    const validItems = orderItems.filter(item => item.itemName && item.quantity > 0);
    if (validItems.length === 0) {
      setError('Please provide at least one valid item with name and quantity for the order');
      showError('Please provide at least one valid item with name and quantity for the order');
      return;
    }
    
    setLoading(true);
    
    try {
      // Use batch endpoint to avoid duplicate orderId issues
      await createIncomingItemsBatch({
        orderId: orderInfo.orderId,
        expectedDeliveryDate: orderInfo.expectedDeliveryDate,
        supplierName: orderInfo.supplierName,
        supplierContact: orderInfo.supplierContact,
        items: validItems.map(item => ({
          itemName: item.itemName,
          quantity: item.quantity,
          description: item.description,
          warrantyDate: item.warrantyDate
        }))
      });
      
      setSuccessMessage(`Successfully created ${validItems.length} item(s) for order ${orderInfo.orderId}`);
      showSuccess(`Successfully created ${validItems.length} item(s) for order ${orderInfo.orderId}`);
      
      // Reset form
      setOrderInfo({
        orderId: '',
        expectedDeliveryDate: '',
        supplierName: '',
        supplierContact: ''
      });
      
      setOrderItems([
        { itemName: '', quantity: 1, description: '', warrantyDate: '' }
      ]);
      
      // Reset validation states
      setValidationErrors({
        orderId: '',
        expectedDeliveryDate: '',
        supplierName: '',
        supplierContact: '',
        items: [{ itemName: '', quantity: '', description: '' }]
      });
      
      setFormTouched({
        orderId: false,
        expectedDeliveryDate: false,
        supplierName: false,
        supplierContact: false,
        items: [{ itemName: false, quantity: false, description: false }]
      });
      
    } catch (err) {
      const msg = err?.message || err?.response?.data?.message || 'Error creating new order';
      setError(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Function to format date
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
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
    <div className="add-item-container">
      <div className="add-item-header">
        <h2 className="add-item-title">
          <FiPlus className="add-item-title-icon" /> Add New Order
        </h2>
        <p className="add-item-subtitle">
          Create a new incoming order to be processed through the logistics system
        </p>
      </div>
      
      {/* Error and success messages */}
      {error && <div className="add-item-error-message">{error}</div>}
      {successMessage && <div className="add-item-success-message">{successMessage}</div>}
      
      <div className="add-item-card">
        <form onSubmit={handleCreateItems} className="add-item-form">
          <div className="add-item-form-section">
            <h3 className="add-item-section-title">Order Details</h3>
            <div className="add-item-form-row">
              <div className="add-item-form-group">
                <label htmlFor="orderId">
                  <FiFileText className="add-item-input-icon" />
                  Order ID*
                </label>
                <input
                  type="text"
                  id="orderId"
                  name="orderId"
                  value={orderInfo.orderId}
                  onChange={handleOrderInfoChange}
                  onBlur={() => handleBlur('orderId')}
                  className={`add-item-form-input ${formTouched.orderId && validationErrors.orderId ? 'error' : ''}`}
                  placeholder="Enter order ID"
                  required
                />
                {formTouched.orderId && validationErrors.orderId && (
                  <div className="add-item-validation-error">
                    <FiAlertCircle /> {validationErrors.orderId}
                  </div>
                )}
              </div>
              
              <div className="add-item-form-group">
                <label htmlFor="expectedDeliveryDate">
                  <FiCalendar className="add-item-input-icon" />
                  Expected Delivery Date
                </label>
                <input
                  type="date"
                  id="expectedDeliveryDate"
                  name="expectedDeliveryDate"
                  value={orderInfo.expectedDeliveryDate}
                  onChange={handleOrderInfoChange}
                  onBlur={() => handleBlur('expectedDeliveryDate')}
                  className={`add-item-form-input ${formTouched.expectedDeliveryDate && validationErrors.expectedDeliveryDate ? 'error' : ''}`}
                />
                {formTouched.expectedDeliveryDate && validationErrors.expectedDeliveryDate && (
                  <div className="add-item-validation-error">
                    <FiAlertCircle /> {validationErrors.expectedDeliveryDate}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="add-item-form-section">
            <h3 className="add-item-section-title">Supplier Information</h3>
            <div className="add-item-form-row">
              <div className="add-item-form-group">
                <label htmlFor="supplierName">
                  <FiUser className="add-item-input-icon" />
                  Supplier Name
                </label>
                <input
                  type="text"
                  id="supplierName"
                  name="supplierName"
                  value={orderInfo.supplierName}
                  onChange={handleOrderInfoChange}
                  onBlur={() => handleBlur('supplierName')}
                  className={`add-item-form-input ${formTouched.supplierName && validationErrors.supplierName ? 'error' : ''}`}
                  placeholder="Enter supplier name"
                />
                {formTouched.supplierName && validationErrors.supplierName && (
                  <div className="add-item-validation-error">
                    <FiAlertCircle /> {validationErrors.supplierName}
                  </div>
                )}
              </div>
              
              <div className="add-item-form-group">
                <label htmlFor="supplierContact">
                  <FiPhone className="add-item-input-icon" />
                  Supplier Contact
                </label>
                <input
                  type="text"
                  id="supplierContact"
                  name="supplierContact"
                  value={orderInfo.supplierContact}
                  onChange={handleOrderInfoChange}
                  onBlur={() => handleBlur('supplierContact')}
                  className={`add-item-form-input ${formTouched.supplierContact && validationErrors.supplierContact ? 'error' : ''}`}
                  placeholder="Enter supplier contact"
                />
                {formTouched.supplierContact && validationErrors.supplierContact && (
                  <div className="add-item-validation-error">
                    <FiAlertCircle /> {validationErrors.supplierContact}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="add-item-form-section">
            <div className="add-item-section-title-row">
              <h3 className="add-item-section-title">Item Details</h3>
              <button 
                type="button" 
                onClick={addItemToOrder}
                className="add-item-add-item-button"
              >
                <FiPlus /> Add Another Item
              </button>
            </div>
            
            {orderItems.map((item, index) => (
              <div key={index} className="add-item-item-container">
                <div className="add-item-item-header">
                  <h4 className="add-item-item-title">Item {index + 1}</h4>
                  <button 
                    type="button" 
                    onClick={() => removeItemFromOrder(index)}
                    className="add-item-remove-item-button"
                  >
                    <FiTrash />
                  </button>
                </div>
                
                <div className="add-item-form-row">
                  <div className="add-item-form-group">
                    <label htmlFor={`itemName-${index}`}>
                      <FiPackage className="add-item-input-icon" />
                      Item Name*
                    </label>
                    <input
                      type="text"
                      id={`itemName-${index}`}
                      name="itemName"
                      value={item.itemName}
                      onChange={(e) => handleItemChange(index, e)}
                      onBlur={() => handleItemBlur(index, 'itemName')}
                      className={`add-item-form-input ${
                        formTouched.items[index]?.itemName && validationErrors.items[index]?.itemName ? 'error' : ''
                      }`}
                      placeholder="Enter item name"
                      required
                    />
                    {formTouched.items[index]?.itemName && validationErrors.items[index]?.itemName && (
                      <div className="add-item-validation-error">
                        <FiAlertCircle /> {validationErrors.items[index].itemName}
                      </div>
                    )}
                  </div>
                  
                  <div className="add-item-form-group">
                    <label htmlFor={`quantity-${index}`}>
                      <FiPackage className="add-item-input-icon" />
                      Quantity*
                    </label>
                    <input
                      type="number"
                      id={`quantity-${index}`}
                      name="quantity"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, e)}
                      onBlur={() => handleItemBlur(index, 'quantity')}
                      className={`add-item-form-input ${
                        formTouched.items[index]?.quantity && validationErrors.items[index]?.quantity ? 'error' : ''
                      }`}
                      min="1"
                      required
                    />
                    {formTouched.items[index]?.quantity && validationErrors.items[index]?.quantity && (
                      <div className="add-item-validation-error">
                        <FiAlertCircle /> {validationErrors.items[index].quantity}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="add-item-form-group full-width">
                  <label htmlFor={`description-${index}`}>
                    <FiFileText className="add-item-input-icon" />
                    Description
                  </label>
                  <textarea
                    id={`description-${index}`}
                    name="description"
                    value={item.description}
                    onChange={(e) => handleItemChange(index, e)}
                    className="add-item-form-textarea"
                    placeholder="Enter item description"
                    rows="2"
                  ></textarea>
                </div>
                
                {/* <div className="add-item-form-group">
                  <label htmlFor={`warrantyDate-${index}`}>
                    <FiCalendar className="add-item-input-icon" />
                    Warranty End Date
                  </label>
                  <input
                    type="date"
                    id={`warrantyDate-${index}`}
                    name="warrantyDate"
                    value={item.warrantyDate}
                    onChange={e => handleItemChange(index, e)}
                    className="add-item-form-input"
                    placeholder="mm/dd/yyyy"
                  />
                </div> */}
              </div>
            ))}
          </div>
          
          <div className="add-item-form-actions">
            <div className="add-item-timestamp">
              <FiCalendar className="add-item-timestamp-icon" />
              <span>{new Date().toLocaleDateString()}</span>
            </div>
            
            <button 
              type="submit" 
              className="add-item-submit-button"
              disabled={loading}
            >
              <FiSave /> Save Order with {orderItems.filter(item => item.itemName).length} Item(s)
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}

export default AddItem;
