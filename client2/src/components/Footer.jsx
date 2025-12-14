import React from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiPhone, FiMapPin, FiHelpCircle, FiFileText } from 'react-icons/fi';
import './Footer.css';
import { getUserRole } from '../utils/authService';

function Footer() {
  const currentYear = new Date().getFullYear();
  const userRole = getUserRole();
  const isSecurity = userRole === 'security';
  const isQuality = userRole === 'quality';
  
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section about">
            <div className="footer-logo">
              <span>LogiManage KDU</span>
            </div>
            <p className="footer-description">
              KDU Logistics Management System
              <img src="/icon.png" alt="LogiManage Icon" className="footer-icon" />
            </p>
          </div>
          
          <div className="footer-section links">
            <h3>Quick Links</h3>
            {isSecurity ? (
              <ul>
                <li><Link to="/view-orders">View & Check Orders</Link></li>
                <li><Link to="/view-check">View Orders History</Link></li>
              </ul>
            ) : isQuality ? (
              <ul>
                <li><Link to="/">Dashboard</Link></li>
                <li><Link to="/quality-check">Quality Inspection</Link></li>
                <li><Link to="/inspection-history">Inspection History</Link></li>
              </ul>
            ) : (
              <ul>
                <li><Link to="/">Dashboard</Link></li>
                <li><Link to="/manage-items">Manage Orders & Items</Link></li>
                <li><Link to="/add-item">Add New Oder</Link></li>
                <li><Link to="/transfer-items">Transfer Items</Link></li>
                <li><Link to="/item-history">Oders History</Link></li>
              </ul>
            )}
          </div>
          
          <div className="footer-section contact">
            <h3>Support</h3>
            <div className="contact-info">
              <p><FiMapPin /> IT Department, Main Campus</p>
              <p><FiPhone /> Extension: 4567</p>
              <p><FiMail /> support@kdu.ac.lk</p>
            </div>
          </div>
        </div>
        
        <div className="footer-bottom">
          <div className="copyright">
            <p>&copy; {currentYear} LogiManage KDU. All rights reserved.</p>
          </div>
          <div className="footer-legal-links">
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
