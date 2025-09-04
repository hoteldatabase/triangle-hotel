// Verification script to compare signature outputs locally
// Usage: node backend/scripts/verify-sign.js

const crypto = require('crypto');
const config = require('../config/config');

// Paste the exact string to sign captured from backend logs (no trailing newline)
const dataToSign = 'appid=1484026734438407&business_type=BuyGoods&callback_info=Triangle Hotel Booking&merch_code=320442&merch_order_id=TH1756989952642&method=payment.preorder&nonce_str=5858661BEFACC2B33AA7DBA3FCB2A1F7&notify_url=http://localhost:5000/api/payment/notify&payee_identifier=320442&payee_identifier_type=04&payee_type=3000&redirect_url=http://localhost:8080/payment-success&timeout_express=120m&timestamp=1756989952&title=Triangle Hotel Room 001&total_amount=100&trade_type=Checkout&trans_currency=ETB&version=1.0';

function signPkcs1v15(text, privateKey) {
  const sig = crypto.sign('sha256', Buffer.from(text, 'utf8'), {
    key: privateKey,
    padding: crypto.constants.RSA_PKCS1_PADDING,
  });
  return sig.toString('base64');
}

function signPss(text, privateKey) {
  const sig = crypto.sign('sha256', Buffer.from(text, 'utf8'), {
    key: privateKey,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  });
  return sig.toString('base64');
}

console.log('Using signAlgorithm in config:', config.signAlgorithm || '(empty => PKCS#1 v1.5)');
console.log('Data length:', dataToSign.length);

try {
  const v15 = signPkcs1v15(dataToSign, config.privateKey);
  console.log('PKCS#1 v1.5 signature (base64):');
  console.log(v15);
} catch (e) {
  console.error('PKCS#1 v1.5 signing failed:', e.message);
}

try {
  const pss = signPss(dataToSign, config.privateKey);
  console.log('PSS signature (base64):');
  console.log(pss);
} catch (e) {
  console.error('PSS signing failed:', e.message);
}


