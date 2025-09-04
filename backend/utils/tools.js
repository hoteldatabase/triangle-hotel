const crypto = require("crypto");
const config = require("../config/config");
const pmlib = require("./sign-util-lib");

// Fields not participating in signature
const excludeFields = [
    "sign",
    "sign_type",
    "header",
    "refund_info",
    "openType",
    "raw_request",
    "biz_content",
];

/**
 * Create timestamp (UTC seconds)
 */
function createTimeStamp() {
    return Math.floor(Date.now() / 1000).toString();
}

/**
 * Create random nonce string (32 characters max)
 */
function createNonceStr() {
    return crypto.randomBytes(16).toString('hex').toUpperCase();
}

/**
 * Sign request object with private key
 */
function signRequestObject(requestObject) {
    let fields = [];
    let fieldMap = {};
    
    // Add main fields
    for (let key in requestObject) {
        if (excludeFields.indexOf(key) >= 0) {
            continue;
        }
        fields.push(key);
        fieldMap[key] = requestObject[key];
    }
    
    // Add fields from biz_content
    if (requestObject.biz_content) {
        let biz = requestObject.biz_content;
        for (let key in biz) {
            if (excludeFields.indexOf(key) >= 0) {
                continue;
            }
            fields.push(key);
            fieldMap[key] = biz[key];
        }
    }
    
    // Sort by ASCII
    fields.sort();

    let signStrList = [];
    for (let i = 0; i < fields.length; i++) {
        let key = fields[i];
        signStrList.push(key + "=" + fieldMap[key]);
    }
    let signOriginStr = signStrList.join("&");
    console.log("String to sign:", signOriginStr);
    
    return signString(signOriginStr, config.privateKey);
}

/**
 * Sign string with private key using SHA256withRSA
 */
function signString(text, privateKey) {
    try {
        const usePss = (config.signAlgorithm || '').toUpperCase() === 'PSS';
        const sha256withrsa = new pmlib.rs.KJUR.crypto.Signature({
            alg: usePss ? "SHA256withRSAandMGF1" : "SHA256withRSA",
        });
        sha256withrsa.init(privateKey);
        sha256withrsa.updateString(text);
        const sign = pmlib.rs.hextob64(sha256withrsa.sign());
        console.log('Signature (base64):', sign);
        return sign;
    } 
    
    catch (error) {
        console.error("Error signing string:", error);
        throw error;
    }
}

/**
 * Verify signature
 */
function verifySignature(text, signature, publicKey) {
    try {
        const usePss = (config.signAlgorithm || '').toUpperCase() === 'PSS';
        const verifier = crypto.createVerify('sha256');
        verifier.update(text);
        return verifier.verify({
            key: publicKey,
            padding: usePss ? crypto.constants.RSA_PKCS1_PSS_PADDING : crypto.constants.RSA_PKCS1_PADDING,
            saltLength: usePss ? crypto.constants.RSA_PSS_SALTLEN_DIGEST : undefined
        }, signature, 'base64');
    } catch (error) {
        console.error("Error verifying signature:", error);
        return false;
    }
}

/**
 * Create raw request string for checkout URL
 */
function createRawRequest(prepayId) {
    let map = {
        appid: config.merchantAppId,
        merch_code: config.merchantCode,
        nonce_str: createNonceStr(),
        prepay_id: prepayId,
        timestamp: createTimeStamp(),
    };
    
    let sign = signRequestObject(map);
    
    // Order by ASCII in array
    let rawRequest = [
        "appid=" + map.appid,
        "merch_code=" + map.merch_code,
        "nonce_str=" + map.nonce_str,
        "prepay_id=" + map.prepay_id,
        "timestamp=" + map.timestamp,
        "sign=" + sign,
        "sign_type=SHA256WithRSA",
    ].join("&");
    
    return rawRequest;
}

/**
 * Create checkout URL
 */
function createCheckoutUrl(prepayId) {
    let rawRequest = createRawRequest(prepayId);
    return config.webBaseUrl + rawRequest + config.otherParams;
}

module.exports = {
    createTimeStamp,
    createNonceStr,
    signRequestObject,
    signString,
    verifySignature,
    createRawRequest,
    createCheckoutUrl
};
