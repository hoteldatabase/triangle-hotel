# Telebirr Payment Integration - Complete Guide

This guide explains how the Telebirr payment system has been integrated into the Triangle Hotel application.

## 🏗️ Architecture Overview

The integration follows a secure backend-to-backend architecture with frontend integration:

```
Frontend (React) → Backend (Node.js) → Telebirr API
```

## 📁 Project Structure

```
triangle-hotel/
├── backend/
│   ├── config/
│   │   └── config.js              # Telebirr credentials and configuration
│   ├── services/
│   │   ├── applyFabricTokenService.js      # Token management
│   │   ├── requestCreateOrderService.js    # Order creation
│   │   ├── queryOrderService.js            # Payment verification
│   │   ├── refundOrderService.js           # Refund processing
│   │   └── paymentNotificationService.js   # Webhook handling
│   ├── utils/
│   │   ├── tools.js               # Signature generation & utilities
│   │   └── sign-util-lib.js       # RSA signature library
│   ├── routes/
│   │   └── paymentRoutes.js       # API endpoints
│   └── server.js                  # Express server
│
└── frontend/
    ├── src/
    │   ├── services/
    │   │   └── telebirrService.ts  # Frontend payment service
    │   └── pages/
    │       ├── PaymentPage.tsx     # Payment initiation
    │       ├── PaymentSuccess.tsx  # Payment verification
    │       └── TestPayment.tsx     # Testing interface
    └── .env.example               # Environment variables
```

## 🔧 Configuration

### Backend Configuration

Update `backend/config/config.js` with your Telebirr credentials:

```javascript
module.exports = {
  baseUrl: "https://developerportal.ethiotelebirr.et:38443/apiaccess/payment/gateway",
  fabricAppId: "your_x_app_key",
  appSecret: "your_app_secret", 
  merchantAppId: "your_merchant_app_id",
  merchantCode: "your_merchant_code",
  // ... other configurations
};
```

### Environment Variables

Create `.env` files for both frontend and backend:

**Backend `.env`:**
```bash
PORT=5000
TELEBIRR_NOTIFY_URL=http://localhost:5000/api/payment/notify
TELEBIRR_REDIRECT_URL=http://localhost:3000/payment-success
```

**Frontend `.env`:**
```bash
VITE_BACKEND_URL=http://localhost:5000
```

## 🔄 Payment Flow

### 1. Payment Initiation

```typescript
// Frontend calls backend to create order
const result = await telebirrService.createOrder({
  title: "Hotel Booking - Room 101",
  amount: 1500,
  redirectUrl: "http://localhost:3000/payment-success"
});

// Redirect to Telebirr checkout
if (result.success) {
  telebirrService.startPayment(result.checkoutUrl);
}
```

### 2. Backend Order Creation

```javascript
// 1. Get fabric token
const tokenResult = await applyFabricToken();

// 2. Create signed request
const orderRequest = {
  timestamp: tools.createTimeStamp(),
  nonce_str: tools.createNonceStr(),
  method: "payment.preorder",
  version: "1.0",
  biz_content: {
    appid: config.merchantAppId,
    merch_code: config.merchantCode,
    title: "Hotel Booking",
    total_amount: "1500",
    trade_type: "Checkout",
    // ... other fields
  }
};

// 3. Sign request
orderRequest.sign = tools.signRequestObject(orderRequest);
orderRequest.sign_type = "SHA256WithRSA";

// 4. Send to Telebirr
const response = await request(telebirrOptions);
```

### 3. Payment Verification

```typescript
// Query payment status
const queryResult = await telebirrService.queryOrder({
  merchantOrderId: "TH1703091234567"
});

// Handle different statuses
switch (queryResult.orderStatus.trade_status) {
  case 'Completed': // Payment successful
  case 'Pending':   // Still processing  
  case 'Failed':    // Payment failed
  case 'Expired':   // Payment expired
}
```

### 4. Webhook Handling

```javascript
// Verify signature of incoming notification
const isValid = verifyNotificationSignature(notification);

if (isValid) {
  switch (notification.trade_status) {
    case 'Completed':
      handleSuccessfulPayment(notification);
      break;
    case 'Failed':
      handleFailedPayment(notification);
      break;
  }
}
```

## 🔐 Security Features

### RSA Signature Verification

All requests to Telebirr are signed using RSA SHA256:

```javascript
// Create signature string
const signString = "appid=123&amount=1500&method=payment.preorder&...";

// Sign with private key
const signature = signString(signString, privateKey);

// Add to request
request.sign = signature;
request.sign_type = "SHA256WithRSA";
```

### Webhook Security

Payment notifications are verified:

```javascript
function verifyNotificationSignature(notification) {
  const { sign, sign_type, ...dataToVerify } = notification;
  
  // Recreate signature string
  const fields = Object.keys(dataToVerify).sort();
  const signStr = fields.map(key => `${key}=${dataToVerify[key]}`).join("&");
  
  // Verify with Telebirr public key
  return tools.verifySignature(signStr, sign, config.publicKey);
}
```

## 🧪 Testing

### Test Payment Page

Access `/test-payment` to test the integration:

1. Enter payment title and amount
2. Click "Test Telebirr Payment"
3. Complete payment in Telebirr interface
4. Return to verify payment status

### API Testing

Test individual endpoints:

```bash
# Create order
curl -X POST http://localhost:5000/api/payment/create-order \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Payment","amount":100}'

# Query order
curl -X POST http://localhost:5000/api/payment/query-order \
  -H "Content-Type: application/json" \
  -d '{"merchantOrderId":"TH1703091234567"}'
```

## 🚀 Deployment Considerations

### Production URLs

Update configuration for production:

```javascript
// Production notify URL (must be publicly accessible)
notifyUrl: "https://your-domain.com/api/payment/notify"

// Production redirect URL  
redirectUrl: "https://your-domain.com/payment-success"
```

### Webhook Whitelisting

Ensure your notification URL is whitelisted with Telebirr:
- Must be HTTPS in production
- Must respond with 200 status for successful notifications
- Should validate all incoming signatures

### Environment Security

- Never commit private keys to version control
- Use environment variables for sensitive data
- Rotate keys periodically
- Monitor payment logs for suspicious activity

## 📊 Monitoring & Logging

The integration includes comprehensive logging:

```javascript
// All payment requests are logged
console.log("Payment request:", requestObject);

// Response handling
console.log("Payment response:", response);

// Error tracking
console.error("Payment error:", error);
```

## 🔧 Troubleshooting

### Common Issues

1. **Invalid Signature**: Check private key format and signing algorithm
2. **Token Expired**: Fabric tokens expire after 1 hour - automatically refreshed
3. **Network Errors**: Verify Telebirr API accessibility
4. **Webhook Not Received**: Check URL whitelisting and public accessibility

### Debug Mode

Enable debug logging:

```javascript
// In development
console.log("String to sign:", signOriginStr);
console.log("Generated signature:", signature);
console.log("Request options:", options);
```

## 📚 API Reference

### Frontend Service Methods

```typescript
telebirrService.createOrder(paymentData)      // Create payment order
telebirrService.queryOrder(queryData)         // Query payment status  
telebirrService.refundOrder(refundData)       // Process refund
telebirrService.startPayment(checkoutUrl)     // Redirect to payment
```

### Backend API Endpoints

```
POST /api/payment/create-order    # Create new payment order
POST /api/payment/query-order     # Query payment status
POST /api/payment/refund-order    # Process payment refund
POST /api/payment/notify          # Payment notification webhook
GET  /api/payment/health          # Health check endpoint
```

## 🎯 Integration Checklist

- [ ] Backend server configured with Telebirr credentials
- [ ] RSA keys properly formatted and configured
- [ ] Webhook URL accessible and whitelisted
- [ ] Frontend integrated with backend APIs
- [ ] Payment flow tested end-to-end
- [ ] Error handling implemented
- [ ] Logging and monitoring in place
- [ ] Production environment configured
- [ ] Security measures validated

This integration provides a complete, secure, and robust Telebirr payment solution for the Triangle Hotel application.
