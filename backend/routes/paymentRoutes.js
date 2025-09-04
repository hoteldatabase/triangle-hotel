const express = require('express');
const router = express.Router();

// Import service modules
const { createOrder } = require('../services/requestCreateOrderService');
const { queryOrder } = require('../services/queryOrderService');
const { refundOrder } = require('../services/refundOrderService');
const { handlePaymentNotification } = require('../services/paymentNotificationService');

// Create order endpoint
router.post('/create-order', createOrder);

// Query order status endpoint
router.post('/query-order', queryOrder);

// Refund order endpoint
router.post('/refund-order', refundOrder);

// Payment notification webhook endpoint
router.post('/notify', handlePaymentNotification);

// Test endpoint to verify API is working
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Payment API is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
