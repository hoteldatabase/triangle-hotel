// RSA signature utility library
const crypto = require('crypto');

// Simple implementation of RSA signature utilities
const rs = {
  KJUR: {
    crypto: {
      Signature: function(config) {
        this.alg = config.alg;
        this.privateKey = null;
        
        this.init = function(privateKey) {
          this.privateKey = privateKey;
        };
        
        this.updateString = function(text) {
          this.text = text;
        };
        
        this.sign = function() {
          if (this.alg === 'SHA256withRSA') {
            const sign = crypto.sign('sha256', Buffer.from(this.text), {
              key: this.privateKey,
              padding: crypto.constants.RSA_PKCS1_PADDING
            });
            return sign.toString('hex');
          }
          // Backward compatibility if explicitly using MGF1 (PSS) was configured elsewhere
          if (this.alg === 'SHA256withRSAandMGF1') {
            const sign = crypto.sign('sha256', Buffer.from(this.text), {
              key: this.privateKey,
              padding: crypto.constants.RSA_PKCS1_PADDING
            });
            return sign.toString('hex');
          }
          throw new Error('Unsupported algorithm');
        };
      }
    }
  },
  
  hextob64: function(hex) {
    return Buffer.from(hex, 'hex').toString('base64');
  }
};

module.exports = { rs };
