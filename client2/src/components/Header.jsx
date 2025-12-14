import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { 
  FiMenu, FiX, FiPackage, FiUser, 
  FiHome, FiBox, FiLogOut, FiSettings,
  FiPlus, FiSend, FiTruck, FiCheckCircle,
  FiList, FiDatabase, FiBell
} from 'react-icons/fi';
import { fetchNotifications, markNotificationRead, clearAllNotifications } from '../utils/notificationApi';
import './Header.css';

function Header({ userRole, userName, onLogout }) {
  // Clear all notifications handler
  const handleClearNotifications = async () => {
    await clearAllNotifications();
    setLoadingNotifications(true);
    fetchNotifications().then(data => {
      setNotifications(data);
      setLoadingNotifications(false);
    }).catch(() => setLoadingNotifications(false));
  };
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  useEffect(() => {
    if (userRole === 'security' || userRole === 'quality' || userRole === 'logistics') {
      setLoadingNotifications(true);
      fetchNotifications().then(data => {
        setNotifications(data);
        setLoadingNotifications(false);
      }).catch(() => setLoadingNotifications(false));
    }
  }, [userRole]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markNotificationRead(notification._id);
      setNotifications(notifications.map(n => n._id === notification._id ? { ...n, isRead: true } : n));
    }
    setShowNotifications(false);
    if (notification.link) {
      window.location.href = notification.link;
    }
  };
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation(); 

  const getRoleNavItems = () => {
    const commonItems = [
      { path: '/', icon: <FiHome />, label: 'Dashboard' },
    ];

    if (userRole === 'logistics') {
      return [
        ...commonItems,
        { path: '/manage-items', icon: <FiBox />, label: 'Manage Orders & Items' },
        { path: '/add-item', icon: <FiPlus />, label: 'Add New Order' },
        { path: '/transfer-items', icon: <FiSend />, label: 'Transfer Items' },
        { path: '/item-history', icon: <FiDatabase />, label: 'Orders History' },
      ];
    } else if (userRole === 'security') {
      return [
        ...commonItems,
        { path: '/view-orders', icon: <FiTruck />, label: 'View & Check Orders' },
        { path: '/view-check', icon: <FiDatabase />, label: 'View Orders History' }
      ];
    } else if (userRole === 'quality') {
      return [
        ...commonItems,
        { path: '/quality-check', icon: <FiCheckCircle />, label: 'Quality Inspection' },
        { path: '/inspection-history', icon: <FiDatabase />, label: 'Inspection History' },
      ];
    }
    
    return commonItems;
  };

  const navItems = getRoleNavItems();

  useEffect(() => {
    const handleScroll = () => {
      const offset = window.scrollY;
      if (offset > 30) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    handleScroll();
    
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const userProfileElement = document.querySelector('.user-profile');
      if (userMenuOpen && userProfileElement && !userProfileElement.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    setUserMenuOpen(false);
    onLogout();
  };

  const getRoleDisplayName = () => {
    switch(userRole) {
      case 'logistics':
        return 'Logistics Officer';
      case 'quality':
        return 'Quality Officer';
      case 'security':
        return 'Security Officer';
      default:
        return 'User';
    }
  };

  return (
    <header className={`app-header ${scrolled ? 'app-header-scrolled' : ''}`}>
      <div className="app-header-container">
        <motion.div 
          className="app-header-logo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Link to="/">
            <span>LogiManage KDU</span>
          </Link>
        </motion.div>

        {/* Desktop Navigation */}
        <nav className="app-header-desktop-nav">
          <ul className="app-header-nav-links">
            {navItems.map((item, index) => {
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              
              return (
                <motion.li key={index} whileHover={{ y: -2 }}>
                  <Link to={item.path} className={isActive ? 'active-page' : ''}>
                    <span className="app-header-nav-icon">{item.icon}</span>
                    <span className="app-header-nav-text">{item.label}</span>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </nav>


        {/* Notification Bell for All Officers */}
        {(userRole === 'security' || userRole === 'quality' || userRole === 'logistics') && (
          <div className="app-header-notification-bell">
            <FiBell className="bell-icon" onClick={() => setShowNotifications(!showNotifications)} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            {showNotifications && (
              <div className="notification-dropdown">
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'0 12px 4px 12px'}}>
                  <span style={{fontWeight:'bold'}}>Notifications</span>
                  {notifications.length > 0 && (
                    <button onClick={handleClearNotifications} style={{background:'none',border:'none',color:'#ef4444',cursor:'pointer',fontWeight:'bold'}}>Clear All</button>
                  )}
                </div>
                {loadingNotifications ? (
                  <div className="notification-loading">Loading...</div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">No notifications</div>
                ) : (
                  <ul>
                    {notifications.map(n => (
                      <li key={n._id} className={n.isRead ? '' : 'unread'} onClick={() => handleNotificationClick(n)}>
                        {n.message}
                        <span className="notification-date">{new Date(n.createdAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {/* User Profile Section */}
        <div className="app-header-user-profile">
          <div 
            className="app-header-user-info" 
            onClick={() => setUserMenuOpen(!userMenuOpen)}
          >
            <div className="app-header-user-avatar">
              <FiUser className="app-header-user-icon" />
            </div>
            <div className="app-header-user-details">
              <span className="app-header-user-name">{userName}</span>
              <span className="app-header-user-role">{getRoleDisplayName()}</span>
            </div>
          </div>

          {/* User Menu Dropdown */}
          {userMenuOpen && (
            <motion.div 
              className="app-header-user-menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()} 
            >
              <ul className="app-header-menu-list">
                <li className="app-header-menu-item"><Link to="/profile" onClick={() => setUserMenuOpen(false)}><FiUser /> My Profile</Link></li>
                <li className="app-header-menu-item"><button onClick={handleLogout}><FiLogOut /> Logout</button></li>
              </ul>
            </motion.div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="app-header-mobile-menu-btn" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <FiX /> : <FiMenu />}
        </div>

        {/* Mobile Navigation */}
        <motion.nav 
          className={`app-header-mobile-nav ${isOpen ? 'app-header-mobile-nav-open' : ''}`}
          initial={{ opacity: 0, x: '100%' }}
          animate={{ 
            opacity: isOpen ? 1 : 0,
            x: isOpen ? 0 : '100%'
          }}
          transition={{ duration: 0.3 }}
        >
          <div className="app-header-mobile-user-info">
            <div className="app-header-user-avatar">
              <FiUser className="app-header-user-icon" />
            </div>
            <div>
              <p className="app-header-mobile-user-name">{userName}</p>
              <p className="app-header-mobile-user-role">{getRoleDisplayName()}</p>
            </div>
          </div>

          <ul className="app-header-mobile-nav-links">
            {navItems.map((item, index) => {
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              
              return (
                <li key={index}>
                  <Link to={item.path} onClick={() => setIsOpen(false)} className={isActive ? 'active-page' : ''}>
                    <span className="app-header-nav-icon">{item.icon}</span>
                    <span className="app-header-nav-text">{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link to="/profile" onClick={() => setIsOpen(false)} className={location.pathname === '/profile' ? 'active-page' : ''}>
                <span className="app-header-nav-icon"><FiUser /></span>
                <span className="app-header-nav-text">My Profile</span>
              </Link>
            </li>
            <li className="app-header-mobile-logout">
              <button onClick={() => {
                setIsOpen(false);
                handleLogout();
              }}><span className="app-header-nav-icon"><FiLogOut /></span>
                <span className="app-header-nav-text">Logout</span></button>
            </li>
          </ul>
        </motion.nav>
      </div>
    </header>
  );
}

export default Header;
