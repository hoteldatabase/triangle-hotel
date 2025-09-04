const tools = require("../utils/tools");
const config = require("../config/config");

/**
 * Handle payment notification (webhook) from Telebirr
 */
function handlePaymentNotification(req, res) {
  try {
    console.log("Received payment notification:", req.body);
    
    const notification = req.body;
    
    // Verify the signature
    if (!verifyNotificationSignature(notification)) {
      console.error("Invalid signature in payment notification");
      return res.status(400).json({
        error: "Invalid signature"
      });
    }
    
    // Process the notification based on trade_status
    const {
      merch_order_id,
      payment_order_id,
      trade_status,
      total_amount,
      trans_currency,
      trans_end_time,
      callback_info
    } = notification;
    
    console.log(`Payment notification for order ${merch_order_id}: ${trade_status}`);
    
    // Handle different payment statuses
    switch (trade_status) {
      case 'Completed':
        handleSuccessfulPayment({
          merchantOrderId: merch_order_id,
          paymentOrderId: payment_order_id,
          amount: total_amount,
          currency: trans_currency,
          transactionTime: trans_end_time,
          callbackInfo: callback_info
        });
        break;
        
      case 'Failed':
        handleFailedPayment({
          merchantOrderId: merch_order_id,
          paymentOrderId: payment_order_id
        });
        break;
        
      case 'Pending':
        handlePendingPayment({
          merchantOrderId: merch_order_id,
          paymentOrderId: payment_order_id
        });
        break;
        
      case 'Expired':
        handleExpiredPayment({
          merchantOrderId: merch_order_id,
          paymentOrderId: payment_order_id
        });
        break;
        
      default:
        console.log(`Unknown payment status: ${trade_status}`);
    }
    
    // Respond with success to acknowledge receipt
    res.status(200).json({
      success: true,
      message: "Notification received and processed"
    });
    
  } catch (error) {
    console.error("Error handling payment notification:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message
    });
  }
}

/**
 * Verify the signature of the payment notification
 */
function verifyNotificationSignature(notification) {
  try {
    const { sign, sign_type, ...dataToVerify } = notification;
    
    if (sign_type !== "SHA256WithRSA") {
      console.error("Unsupported signature type:", sign_type);
      return false;
    }
    
    // Create the string to verify (similar to signing process)
    const fields = Object.keys(dataToVerify).sort();
    const signStrList = fields.map(key => `${key}=${dataToVerify[key]}`);
    const signOriginStr = signStrList.join("&");
    
    console.log("String to verify:", signOriginStr);
    
    // Verify signature using Telebirr's public key
    return tools.verifySignature(signOriginStr, sign, config.publicKey);
    
  } catch (error) {
    console.error("Error verifying notification signature:", error);
    return false;
  }
}

/**
 * Handle successful payment
 */
function handleSuccessfulPayment(paymentData) {
  console.log("Payment successful:", paymentData);
  
  // TODO: Update your database with successful payment
  // - Update booking status to confirmed
  // - Send confirmation email to customer
  // - Update room availability
  // - Log the transaction
  
  // Example database update (implement based on your database structure)
  // updateBookingStatus(paymentData.merchantOrderId, 'confirmed');
  // sendConfirmationEmail(paymentData.merchantOrderId);
  // updateRoomAvailability(paymentData.merchantOrderId);
  
  // You can also trigger other business logic here
  console.log(`Order ${paymentData.merchantOrderId} has been confirmed with payment ${paymentData.paymentOrderId}`);
}

/**
 * Handle failed payment
 */
function handleFailedPayment(paymentData) {
  console.log("Payment failed:", paymentData);
  
  // TODO: Update your database with failed payment
  // - Update booking status to failed
  // - Release room availability
  // - Notify customer of failure
  
  console.log(`Order ${paymentData.merchantOrderId} payment failed`);
}

/**
 * Handle pending payment
 */
function handlePendingPayment(paymentData) {
  console.log("Payment pending:", paymentData);
  
  // TODO: Update your database with pending payment
  // - Keep booking in pending status
  // - Set up timeout to check status later
  
  console.log(`Order ${paymentData.merchantOrderId} payment is pending`);
}

/**
 * Handle expired payment
 */
function handleExpiredPayment(paymentData) {
  console.log("Payment expired:", paymentData);
  
  // TODO: Update your database with expired payment
  // - Update booking status to expired
  // - Release room availability
  // - Notify customer of expiration
  
  console.log(`Order ${paymentData.merchantOrderId} payment expired`);
}

module.exports = {
  handlePaymentNotification,
  verifyNotificationSignature,
  handleSuccessfulPayment,
  handleFailedPayment,
  handlePendingPayment,
  handleExpiredPayment
};
