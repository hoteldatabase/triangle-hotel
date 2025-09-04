# Triangle Hotel Backend - Telebirr Payment Integration

This backend provides API endpoints for integrating with Telebirr payment gateway for hotel bookings.

## Features

- **Fabric Token Management**: Automatic token retrieval and refresh
- **Order Creation**: Create payment orders with proper signatures
- **Payment Verification**: Query order status and verify payments
- **Webhook Handling**: Process payment notifications from Telebirr
- **Refund Support**: Handle payment refunds when needed

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Configuration

Create a `.env` file in the backend directory:

```bash
PORT=5000
NODE_ENV=development

# Telebirr Configuration (Update with your credentials)
TELEBIRR_BASE_URL=https://developerportal.ethiotelebirr.et:38443/apiaccess/payment/gateway
TELEBIRR_FABRIC_APP_ID=your_fabric_app_id
TELEBIRR_APP_SECRET=your_app_secret
TELEBIRR_MERCHANT_APP_ID=your_merchant_app_id
TELEBIRR_MERCHANT_CODE=your_merchant_code
TELEBIRR_OPERATOR_ID=your_operator_id

# URLs
TELEBIRR_WEB_BASE_URL=https://developerportal.ethiotelebirr.et:38443/payment/web/paygate?
TELEBIRR_NOTIFY_URL=http://localhost:5000/api/payment/notify
TELEBIRR_REDIRECT_URL=http://localhost:3000/payment-success

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

### 3. Update Configuration

Update `backend/config/config.js` with your actual Telebirr credentials:

- Replace `fabricAppId` with your X-APP-Key
- Replace `appSecret` with your App Secret
- Replace `merchantAppId` with your Merchant App ID
- Replace `merchantCode` with your Merchant Code
- Update RSA keys if different

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Payment Endpoints

- `POST /api/payment/create-order` - Create a new payment order
- `POST /api/payment/query-order` - Query payment status
- `POST /api/payment/refund-order` - Process refund
- `POST /api/payment/notify` - Webhook for payment notifications
- `GET /api/payment/health` - Health check

### Request Examples

#### Create Order
```json
POST /api/payment/create-order
{
  "title": "Hotel Booking - Room 101",
  "amount": 1500,
  "redirectUrl": "http://localhost:3000/payment-success",
  "notifyUrl": "http://localhost:5000/api/payment/notify"
}
```

#### Query Order
```json
POST /api/payment/query-order
{
  "merchantOrderId": "TH1703091234567"
}
```

#### Refund Order
```json
POST /api/payment/refund-order
{
  "merchantOrderId": "TH1703091234567",
  "refundAmount": 1500,
  "refundReason": "Customer cancellation"
}
```

## Telebirr Integration Flow

1. **Apply for Fabric Token**: Authenticate with Telebirr API
2. **Create Order**: Generate signed request for payment
3. **Generate Checkout URL**: Create URL for customer payment
4. **Handle Notifications**: Process payment status updates
5. **Verify Payments**: Query order status for confirmation

## Security Features

- RSA signature verification for all requests
- Request validation and error handling
- Secure webhook processing
- CORS configuration for frontend integration

## Error Handling

The API includes comprehensive error handling:
- Invalid signature detection
- Network error recovery
- Payment status validation
- Timeout management

## Webhook Configuration

Ensure your webhook URL is whitelisted with Telebirr:
- Notify URL: `http://your-domain.com/api/payment/notify`
- Must be accessible from Telebirr servers
- Should handle POST requests with payment status updates

## Development Notes

- All monetary amounts are in Ethiopian Birr (ETB)
- Order IDs are prefixed with "TH" (Triangle Hotel)
- Refund IDs are prefixed with "RF"
- All timestamps are in UTC format
- Payment timeout is set to 120 minutes by default
