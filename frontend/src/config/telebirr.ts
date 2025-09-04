// Telebirr Configuration
// This file contains all Telebirr-related configuration settings

export const TELEBIRR_CONFIG = {
  // API Configuration
  BASE_URL: process.env.REACT_APP_TELEBIRR_BASE_URL || 'https://api.telebirr.et',
  MERCHANT_ID: process.env.REACT_APP_TELEBIRR_MERCHANT_ID || '',
  API_KEY: process.env.REACT_APP_TELEBIRR_API_KEY || '',
  
  // Development Settings
  USE_MOCK: process.env.REACT_APP_USE_MOCK_TELEBIRR === 'true',
  
  // Payment Settings
  CURRENCY: 'ETB',
  LANGUAGE: 'en',
  
  // Callback URLs
  CALLBACK_URL: `${window.location.origin}/payment-callback`,
  SUCCESS_URL: `${window.location.origin}/payment-success`,
  CANCEL_URL: `${window.location.origin}/payment-cancel`,
  
  // Polling Settings
  POLL_INTERVAL: 10000, // 10 seconds
  MAX_POLL_ATTEMPTS: 30, // 5 minutes total
  
  // Validation
  PHONE_REGEX: /^(\+251|0)?[79]\d{8}$/,
  
  // Error Messages
  ERROR_MESSAGES: {
    INVALID_PHONE: 'Please enter a valid Ethiopian phone number',
    INSUFFICIENT_BALANCE: 'Insufficient balance in your Telebirr account',
    NETWORK_ERROR: 'Network error occurred. Please try again.',
    PAYMENT_FAILED: 'Payment failed. Please try again.',
    TIMEOUT: 'Payment verification timed out. Please check your Telebirr app.',
    INVALID_TRANSACTION: 'Invalid transaction. Please try again.',
  },
  
  // Success Messages
  SUCCESS_MESSAGES: {
    PAYMENT_INITIATED: 'Payment initiated successfully. Please complete payment in your Telebirr app.',
    PAYMENT_COMPLETED: 'Payment completed successfully!',
    BOOKING_CONFIRMED: 'Your booking has been confirmed.',
  },
};

// Telebirr API Endpoints
export const TELEBIRR_ENDPOINTS = {
  INITIATE_PAYMENT: '/api/v1/payment/initiate',
  VERIFY_PAYMENT: '/api/v1/payment/verify',
  CANCEL_PAYMENT: '/api/v1/payment/cancel',
  GET_TRANSACTION: '/api/v1/payment/transaction',
};

// Telebirr Payment Status
export const TELEBIRR_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
} as const;

// Telebirr Payment Methods
export const TELEBIRR_PAYMENT_METHODS = {
  MOBILE_MONEY: 'mobile_money',
  BANK_TRANSFER: 'bank_transfer',
  CARD: 'card',
} as const;

// Validation Functions
export const validateTelebirrPhone = (phone: string): boolean => {
  return TELEBIRR_CONFIG.PHONE_REGEX.test(phone);
};

export const formatTelebirrPhone = (phone: string): string => {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // If it starts with 0, replace with +251
  if (digits.startsWith('0')) {
    return '+251' + digits.substring(1);
  }
  
  // If it starts with 251, add +
  if (digits.startsWith('251')) {
    return '+' + digits;
  }
  
  // If it's 9 digits, assume it's a local number and add +251
  if (digits.length === 9) {
    return '+251' + digits;
  }
  
  return phone;
};

// Utility Functions
export const generateTransactionReference = (bookingId: string): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  return `BOOKING_${bookingId}_${timestamp}_${random}`;
};

export const getTelebirrLogo = (): string => {
  return 'https://telebirr.et/assets/images/logo.png';
};

export const getTelebirrAppStoreLink = (): string => {
  return 'https://play.google.com/store/apps/details?id=com.ethiotelecom.telebirr';
};

export const getTelebirrHelpLink = (): string => {
  return 'https://telebirr.et/help';
};
