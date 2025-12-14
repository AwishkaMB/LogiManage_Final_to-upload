import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi';
import './Breadcrumbs.css';

const routeLabels = {
  '': 'Home',
  'add-item': 'Add Item',
  'manage-items': 'Manage Items',
  'item-history': 'Item History',
  'quality-check': 'Quality Check',
  'view-check': 'View Check',
  'transfer-items': 'Transfer Items',
  'view-orders': 'View Orders',
  'user-profile': 'Profile'
};

function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter(x => x);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumbs">
      <ol>
        <li>
          <Link to="/" className="breadcrumb-link">
            Home
          </Link>
        </li>
        {pathnames.map((value, index) => {
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          const label = routeLabels[value] || value;

          return (
            <li key={to}>
              <FiChevronRight className="breadcrumb-separator" />
              {isLast ? (
                <span className="breadcrumb-current">{label}</span>
              ) : (
                <Link to={to} className="breadcrumb-link">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;