const applyFabricToken = require("./applyFabricTokenService");
const tools = require("../utils/tools");
const config = require("../config/config");
const request = require("request");

/**
 * Process refund for a successful payment
 */
async function refundOrder(req, res) {
  try {
    const { 
      merchantOrderId, 
      refundAmount, 
      refundReason,
      notifyUrl 
    } = req.body;
    
    if (!merchantOrderId || !refundAmount) {
      return res.status(400).json({
        error: "Merchant order ID and refund amount are required"
      });
    }
    
    console.log(`Processing refund - Order: ${merchantOrderId}, Amount: ${refundAmount}`);
    
    // Get fabric token first
    const applyFabricTokenResult = await applyFabricToken();
    const fabricToken = applyFabricTokenResult.token;
    
    // Process refund
    const refundResult = await requestRefundOrder(
      fabricToken, 
      merchantOrderId, 
      refundAmount, 
      refundReason,
      notifyUrl
    );
    
    console.log("Refund result:", refundResult);
    
    if (refundResult.result === "SUCCESS") {
      res.json({
        success: true,
        refundInfo: refundResult.biz_content
      });
    } else {
      res.status(400).json({
        error: "Failed to process refund",
        details: refundResult
      });
    }
  } catch (error) {
    console.error("Error processing refund:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message
    });
  }
}

/**
 * Request refund from Telebirr API
 */
async function requestRefundOrder(fabricToken, merchantOrderId, refundAmount, refundReason, notifyUrl) {
  return new Promise((resolve, reject) => {
    const reqObject = createRefundRequestObject(merchantOrderId, refundAmount, refundReason, notifyUrl);
    
    const options = {
      method: "POST",
      url: config.baseUrl + "/payment/v1/merchant/refund",
      headers: {
        "Content-Type": "application/json",
        "X-APP-Key": config.fabricAppId,
        Authorization: fabricToken,
      },
      rejectUnauthorized: false,
      requestCert: false,
      agent: false,
      body: JSON.stringify(reqObject),
    };

    console.log("Refund request:", JSON.stringify(reqObject, null, 2));

    request(options, function (error, response) {
      if (error) {
        console.error("Error processing refund:", error);
        reject(error);
        return;
      }
      
      try {
        const result = JSON.parse(response.body);
        resolve(result);
      } catch (parseError) {
        console.error("Error parsing refund response:", parseError);
        console.error("Response body:", response.body);
        reject(parseError);
      }
    });
  });
}

/**
 * Create request object for refund
 */
function createRefundRequestObject(merchantOrderId, refundAmount, refundReason, notifyUrl) {
  const req = {
    timestamp: tools.createTimeStamp(),
    nonce_str: tools.createNonceStr(),
    method: "payment.refund",
    version: "1.0",
  };
  
  const biz = {
    appid: config.merchantAppId,
    merch_code: config.merchantCode,
    merch_order_id: merchantOrderId,
    refund_order_id: createRefundOrderId(merchantOrderId),
    refund_amount: refundAmount.toString(),
    refund_currency: "ETB",
    refund_reason: refundReason || "Customer requested refund",
    notify_url: notifyUrl || config.notifyUrl,
  };
  
  req.biz_content = biz;
  req.sign = tools.signRequestObject(req);
  req.sign_type = "SHA256WithRSA";
  
  return req;
}

/**
 * Generate unique refund order ID
 */
function createRefundOrderId(originalOrderId) {
  return "RF" + originalOrderId + "_" + Date.now();
}

module.exports = {
  refundOrder,
  requestRefundOrder
};
