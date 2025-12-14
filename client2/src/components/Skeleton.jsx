import React from 'react';
import './Skeleton.css';

export function TableRowSkeleton({ columns = 4 }) {
  return (
    <tr className="skeleton-row">
      {[...Array(columns)].map((_, i) => (
        <td key={i} className="skeleton-cell">
          <div className="skeleton-content"></div>
        </td>
      ))}
    </tr>
  );
}

export function CardSkeleton() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-card-header"></div>
      <div className="skeleton-card-body">
        <div className="skeleton-line"></div>
        <div className="skeleton-line"></div>
        <div className="skeleton-line"></div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="skeleton-form">
      <div className="skeleton-input"></div>
      <div className="skeleton-input"></div>
      <div className="skeleton-input"></div>
      <div className="skeleton-button"></div>
    </div>
  );
}

export default {
  TableRowSkeleton,
  CardSkeleton,
  FormSkeleton
};