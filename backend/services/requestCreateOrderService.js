const applyFabricToken = require("./applyFabricTokenService");
const tools = require("../utils/tools");
const config = require("../config/config");
const request = require("request");

/**
 * Create order and return checkout URL to frontend
 */
async function createOrder(req, res) {
  try {
    const { title, amount, redirectUrl, notifyUrl } = req.body;
    
    if (!title || !amount) {
      return res.status(400).json({
        error: "Title and amount are required"
      });
    }
    
    console.log(`Creating order - Title: ${title}, Amount: ${amount}`);
    
    // Get fabric token first
    const applyFabricTokenResult = await applyFabricToken();
    const fabricToken = applyFabricTokenResult.token;
    console.log("Fabric token obtained:", fabricToken);
    
    // Create order
    const createOrderResult = await requestCreateOrder(
      fabricToken,
      title,
      amount,
      redirectUrl,
      notifyUrl
    );
    
    console.log("Create order result:", createOrderResult);
    
    if (createOrderResult.result === "SUCCESS" && createOrderResult.biz_content) {
      const prepayId = createOrderResult.biz_content.prepay_id;
      const checkoutUrl = tools.createCheckoutUrl(prepayId);
      
      res.json({
        success: true,
        prepayId: prepayId,
        checkoutUrl: checkoutUrl,
        merchantOrderId: createOrderResult.biz_content.merch_order_id
      });
    } else {
      // Surface Telebirr error details to client for easier debugging
      const { code, msg, result, biz_content, message } = createOrderResult || {};
      console.error("Telebirr create-order failed:", createOrderResult);
      res.status(400).json({
        success: false,
        error: "Failed to create order",
        message: msg || message || "",
        code: code || "",
        result: result || "",
        biz_content: biz_content || null,
        details: createOrderResult || null
      });
    }
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message
    });
  }
}

/**
 * Request create order from Telebirr API
 */
async function requestCreateOrder(fabricToken, title, amount, redirectUrl, notifyUrl) {
  return new Promise((resolve, reject) => {
    const reqObject = createRequestObject(title, amount, redirectUrl, notifyUrl);
    
    const authHeader = fabricToken && fabricToken.startsWith('Bearer') ? fabricToken : `Bearer ${fabricToken}`;
    const options = {
      method: "POST",
      url: config.baseUrl + "/payment/v1/merchant/preOrder",
      headers: {
        "Content-Type": "application/json",
        "X-APP-Key": config.fabricAppId,
        Authorization: authHeader,
      },
      rejectUnauthorized: false, // For HTTPS sites
      requestCert: false, // For HTTPS sites
      agent: false, // For HTTPS sites
      body: JSON.stringify(reqObject),
    };

    console.log("Create order request:", JSON.stringify(reqObject, null, 2));

    request(options, function (error, response) {
      if (error) {
        console.error("Error creating order:", error);
        reject(error);
        return;
      }
      
      try {
        const result = JSON.parse(response.body);
        resolve(result);
      } catch (parseError) {
        console.error("Error parsing create order response:", parseError);
        console.error("Response body:", response.body);
        reject(parseError);
      }
    });
  });
}

/**
 * Create request object for order creation
 */
function createRequestObject(title, amount, redirectUrl, notifyUrl) {
  const req = {
    timestamp: tools.createTimeStamp(),
    nonce_str: tools.createNonceStr(),
    method: "payment.preorder",
    version: "1.0",
  };
  
  // Sanitize title to satisfy Telebirr pattern: disallow ~`!#$%^*()\-+=|/<>?;:"[]{}\\&
  const sanitizeTitle = (text) => {
    if (!text || typeof text !== 'string') return 'TriangleHotel';
    // Remove disallowed characters, collapse spaces, trim, and cap length
    const cleaned = text
      .replace(/[~`!#$%^*()\-+=|\/<>?;:\"\[\]{}\\&]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 512);
    return cleaned || 'TriangleHotel';
  };

  const safeTitle = sanitizeTitle(title);

  const biz = {
    notify_url: notifyUrl || config.notifyUrl,
    appid: config.merchantAppId,
    merch_code: config.merchantCode,
    merch_order_id: createMerchantOrderId(),
    trade_type: "Checkout",
    title: safeTitle,
    total_amount: amount.toString(),
    trans_currency: "ETB",
    timeout_express: "120m",
    business_type: "BuyGoods",
    payee_identifier: config.merchantCode,
    payee_identifier_type: "04",
    payee_type: "3000",
    redirect_url: redirectUrl || config.redirectUrl,
    callback_info: "Triangle Hotel Booking",
  };
  
  req.biz_content = biz;
  req.sign = tools.signRequestObject(req);
  req.sign_type = "SHA256WithRSA";
  
  console.log("Created request object:", req);
  return req;
}

/**
 * Generate unique merchant order ID
 */
function createMerchantOrderId() {
  return "TH" + new Date().getTime();
}

module.exports = {
  createOrder,
  requestCreateOrder
};
