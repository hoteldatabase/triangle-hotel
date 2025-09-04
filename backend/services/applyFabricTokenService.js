const https = require("https");
const http = require("http");
const config = require("../config/config");
const request = require("request");

/**
 * Apply for fabric token from Telebirr API
 * This token is required for all subsequent API calls
 */
function applyFabricToken() {
  return new Promise((resolve, reject) => {
    const options = {
      method: "POST",
      url: config.baseUrl + "/payment/v1/token",
      headers: {
        "Content-Type": "application/json",
        "X-APP-Key": config.fabricAppId,
      },
      rejectUnauthorized: false, // For HTTPS sites
      requestCert: false, // For HTTPS sites
      agent: false, // For HTTPS sites
      body: JSON.stringify({
        appSecret: config.appSecret,
      }),
    };
    
    console.log("Applying for fabric token with options:", {
      url: options.url,
      headers: options.headers,
      body: options.body
    });
    
    request(options, function (error, response) {
      if (error) {
        console.error("Error applying for fabric token:", error);
        reject(error);
        return;
      }
      
      try {
        const result = JSON.parse(response.body);
        console.log("Fabric token response:", result);
        
        if (result.token) {
          resolve(result);
        } else {
          reject(new Error("No token received: " + JSON.stringify(result)));
        }
      } catch (parseError) {
        console.error("Error parsing fabric token response:", parseError);
        console.error("Response body:", response.body);
        reject(parseError);
      }
    });
  });
}

module.exports = applyFabricToken;
