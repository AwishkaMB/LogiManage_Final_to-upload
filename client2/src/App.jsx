import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Notification from './components/Notification';
import Home from './pages/Home';
import Login from './pages/Login';
import UserProfile from './pages/UserProfile';
import ManageItems from './pages/ManageItems';
import AddItem from './pages/AddItem';
import TransferItems from './pages/TransferItems';
import ViewOrders from './pages/ViewOrders';
import ViewCheck from './pages/ViewCheck';
import QualityCheck from './pages/QualityCheck';
import InspectionHistory from './pages/InspectionHistory';
import ItemHistory from './pages/ItemHistory';
import { isAuthenticated, logout, getCurrentUser } from './utils/authService';
import { showInfo } from './utils/notificationService';
import './App.css';

function RouteTracker() {
  const location = useLocation();
  
  useEffect(() => {
    if (location.pathname !== '/login') {
      localStorage.setItem('lastPath', location.pathname);
    }
  }, [location]);
  
  return null;
}

function AuthenticatedRoutes({ userRole, userName, onLogout }) {
  const navigate = useNavigate();
  
  useEffect(() => {
    const lastPath = localStorage.getItem('lastPath');
    if (lastPath && lastPath !== window.location.pathname && lastPath !== '/login') {
      navigate(lastPath);
    }
  }, [navigate]);
  
  return (
    <div className="app-container">
      <Header 
        userRole={userRole} 
        userName={userName}
        onLogout={onLogout}
      />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home userRole={userRole} />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/manage-items" element={<ManageItems />} />
          <Route path="/add-item" element={<AddItem />} />
          <Route path="/transfer-items" element={<TransferItems />} />
          <Route path="/view-orders" element={<ViewOrders />} />
          <Route path="/view-check" element={<ViewCheck />} />
          <Route path="/quality-check" element={<QualityCheck />} />
          <Route path="/inspection-history" element={<InspectionHistory />} />
          <Route 
            path="/item-history" 
            element={
              userRole === 'logistics' ? (
                <ItemHistory />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  const [userAuthenticated, setUserAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState('');
  
  useEffect(() => {
    const checkAuthStatus = () => {
      const authStatus = isAuthenticated();
      setUserAuthenticated(authStatus);
      
      if (authStatus) {
        const user = getCurrentUser();
        setUserRole(user?.role || '');
        setUserName(user?.name || '');
      } else {
        setUserRole(null);
        setUserName('');
      }
    };
    
    checkAuthStatus();
    
    window.addEventListener('storage', checkAuthStatus);
    return () => window.removeEventListener('storage', checkAuthStatus);
  }, []);
  
  const handleLogin = (role) => {
    setUserAuthenticated(true);
    setUserRole(role);
    const user = getCurrentUser();
    setUserName(user?.name || '');
  };

  const handleLogout = () => {
    logout();
    setUserAuthenticated(false);
    setUserRole(null);
    setUserName('');
    localStorage.removeItem('lastPath');
    showInfo('You have been logged out');
  };

  return (
    <Router>
      <RouteTracker />
      <Notification />
      <Routes>
        <Route path="/login" element={
          userAuthenticated ? 
            <Navigate to="/" /> : 
            <Login onLogin={handleLogin} />
        } />
        
        <Route path="/*" element={
          userAuthenticated ? (
            <AuthenticatedRoutes 
              userRole={userRole} 
              userName={userName} 
              onLogout={handleLogout} 
            />
          ) : (
            <Navigate to="/login" />
          )
        } />
      </Routes>
    </Router>
  );
}

export default App;
