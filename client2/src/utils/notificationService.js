import { toast } from 'react-toastify';

const recentNotifications = new Map();

const isDuplicate = (type, message) => {
  const key = `${type}:${message}`;
  const now = Date.now();
  const recent = recentNotifications.get(key);
  
  if (recent && now - recent < 3000) {
    return true;
  }

  recentNotifications.set(key, now);
  
  for (const [key, time] of recentNotifications.entries()) {
    if (now - time > 10000) {
      recentNotifications.delete(key);
    }
  }
  
  return false;
};

// Success notification
export const showSuccess = (message) => {
  if (isDuplicate('success', message)) return;
  
  toast.success(message, {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

// Error notification
export const showError = (message) => {
  if (isDuplicate('error', message)) return;
  
  toast.error(message, {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

// Info notification
export const showInfo = (message) => {
  if (isDuplicate('info', message)) return;
  
  toast.info(message, {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

// Warning notification
export const showWarning = (message) => {
  if (isDuplicate('warning', message)) return;
  
  toast.warning(message, {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};
