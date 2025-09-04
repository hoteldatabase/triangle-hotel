const applyFabricToken = require("./applyFabricTokenService");
const tools = require("../utils/tools");
const config = require("../config/config");
const request = require("request");

/**
 * Query order status from Telebirr API
 */
async function queryOrder(req, res) {
  try {
    const { merchantOrderId } = req.body;
    
    if (!merchantOrderId) {
      return res.status(400).json({
        error: "Merchant order ID is required"
      });
    }
    
    console.log(`Querying order status for: ${merchantOrderId}`);
    
    // Get fabric token first
    const applyFabricTokenResult = await applyFabricToken();
    const fabricToken = applyFabricTokenResult.token;
    
    // Query order
    const queryResult = await requestQueryOrder(fabricToken, merchantOrderId);
    
    console.log("Query order result:", queryResult);
    
    if (queryResult.result === "SUCCESS") {
      res.json({
        success: true,
        orderStatus: queryResult.biz_content
      });
    } else {
      res.status(400).json({
        error: "Failed to query order",
        details: queryResult
      });
    }
  } catch (error) {
    console.error("Error querying order:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message
    });
  }
}

/**
 * Request query order from Telebirr API
 */
async function requestQueryOrder(fabricToken, merchantOrderId) {
  return new Promise((resolve, reject) => {
    const reqObject = createQueryRequestObject(merchantOrderId);
    
    const options = {
      method: "POST",
      url: config.baseUrl + "/payment/v1/merchant/queryOrder",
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

    console.log("Query order request:", JSON.stringify(reqObject, null, 2));

    request(options, function (error, response) {
      if (error) {
        console.error("Error querying order:", error);
        reject(error);
        return;
      }
      
      try {
        const result = JSON.parse(response.body);
        resolve(result);
      } catch (parseError) {
        console.error("Error parsing query order response:", parseError);
        console.error("Response body:", response.body);
        reject(parseError);
      }
    });
  });
}

/**
 * Create request object for order query
 */
function createQueryRequestObject(merchantOrderId) {
  const req = {
    timestamp: tools.createTimeStamp(),
    nonce_str: tools.createNonceStr(),
    method: "payment.queryorder",
    version: "1.0",
  };
  
  const biz = {
    appid: config.merchantAppId,
    merch_code: config.merchantCode,
    merch_order_id: merchantOrderId,
  };
  
  req.biz_content = biz;
  req.sign = tools.signRequestObject(req);
  req.sign_type = "SHA256WithRSA";
  
  return req;
}

module.exports = {
  queryOrder,
  requestQueryOrder
};
