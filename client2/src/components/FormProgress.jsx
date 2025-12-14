import React from 'react';
import { FiCheck } from 'react-icons/fi';
import './FormProgress.css';

function FormProgress({ steps, currentStep, completedSteps }) {
  return (
    <div className="form-progress">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.includes(index);
        const isCurrent = currentStep === index;
        
        return (
          <div 
            key={index} 
            className={`progress-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
          >
            <div className="step-indicator">
              {isCompleted ? (
                <FiCheck className="check-icon" />
              ) : (
                <span>{index + 1}</span>
              )}
            </div>
            <span className="step-label">{step}</span>
            {index < steps.length - 1 && <div className="step-connector" />}
          </div>
        );
      })}
    </div>
  );
}

export default FormProgress;