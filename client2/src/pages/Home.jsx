import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FiBox, FiTruck, FiUsers, FiShield, 
  FiClipboard, FiPackage, FiPlus, FiSend,
  FiBarChart2, FiCheckCircle, FiClock, FiList,
  FiDatabase
} from 'react-icons/fi';
import './Home.css';

function Home({ userRole }) {
  // Get role-specific content
  const getRoleContent = () => {
    switch(userRole) {
      case 'logistics':
        return {
          title: "Logistics Management Dashboard",
          description: "Efficiently manage inventory, storage locations, and departmental transfers with our comprehensive logistics tools.",
          features: [
            {
              icon: <FiPackage />,
              title: "Manage Orders & Items",
              description: "Process approved orders for storage and maintain accurate inventory records",
              link: "/manage-items"
            },
            {
              icon: <FiPlus />,
              title: "Add New Order",
              description: "Register new incoming orders with complete documentation and details",
              link: "/add-item"
            },
            {
              icon: <FiSend />,
              title: "Transfer Items",
              description: "Securely transfer orders to departments with proper tracking and receipts",
              link: "/transfer-items"
            },
            {
              icon: <FiDatabase />,
              title: "Orders History",
              description: "View and track all orders in the system and their current status",
              link: "/item-history"
            },
          ]
        };
      case 'quality':
        return {
          title: "Quality Management Dashboard",
          description: "Ensure the highest standards by inspecting and validating all incoming items with our quality control tools.",
          features: [
            {
              icon: <FiCheckCircle />,
              title: "Quality Inspection",
              description: "Perform detailed quality checks on incoming items",
              link: "/quality-check"
            },
            {
              icon: <FiList />,
              title: "Inspection History",
              description: "Track inspection history and maintain quality records",
              link: "/inspection-history"
            }
          ]
        };
      case 'security':
        return {
          title: "Security Operations Dashboard",
          description: "Maintain security protocols by verifying and monitoring all incoming and outgoing items.",
          features: [
            {
              icon: <FiTruck />,
              title: "View & Check Orders",
              description: "Check and verify incoming orders from logistics officers",
              link: "/view-orders"
            },
            {
              icon: <FiDatabase />,
              title: "View Orders History",
              description: "Check and verify incoming orders from logistics officers",
              link: "/view-check"
            }
          ]
        };
      default:
        return {
          title: 'LogiManage KDU Management System',
          description: 'A comprehensive logistics management system designed for efficient inventory control, quality assurance, and security management.',
          features: [
            {
              icon: <FiUsers />,
              title: "User Management",
              description: "Manage user accounts and role-based permissions",
              link: "/"
            },
            {
              icon: <FiBarChart2 />,
              title: "System Analytics",
              description: "View system performance and usage statistics",
              link: "/"
            },
            {
              icon: <FiShield />,
              title: "Security Settings",
              description: "Configure system security settings and protocols",
              link: "/"
            }
          ]
        };
    }
  };
  
  const content = getRoleContent();

  // Role indicator icon
  const getRoleIcon = () => {
    switch(userRole) {
      case 'quality':
        return <FiClipboard className="home-page__role-indicator-icon" />;
      case 'security':
        return <FiShield className="home-page__role-indicator-icon" />;
      default:
        return <FiUsers className="home-page__role-indicator-icon" />;
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };
  
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  useEffect(() => {
    // Scroll to top when component mounts
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="home-page">
      
      {/* Welcome Section */}
      <section className="home-page__hero-section">
        <div className="home-page__hero-container">
          <motion.div 
            className="home-page__hero-content"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              {content.title}
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.4 }}
            >
              {content.description}
            </motion.p>
          </motion.div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="home-page__features-section">
        <div className="home-page__features-container">
          <motion.h2 
            className="home-page__section-title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {userRole ? `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} Tools` : 'System Tools'}
          </motion.h2>
          
          <motion.div 
            className="home-page__features-grid"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {content.features.map((feature, index) => (
              <motion.div
                key={index}
                className="home-page__feature-card"
                variants={itemVariants}
                whileHover={{ 
                  y: -8, 
                  boxShadow: '0 15px 30px rgba(0, 0, 0, 0.1)',
                  transition: { duration: 0.3 }
                }}
              >
                <Link to={feature.link || "/"} className="home-page__feature-link">
                  <div className="home-page__feature-icon">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </div>
  );
}

export default Home;
