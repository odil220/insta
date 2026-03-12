const CryptoJS = require('crypto-js');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key!';

/**
 * Encrypt message content
 */
const encryptMessage = (content) => {
  try {
    // Generate random IV
    const iv = CryptoJS.lib.WordArray.random(16);
    
    // Encrypt
    const encrypted = CryptoJS.AES.encrypt(content, ENCRYPTION_KEY, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    
    return {
      content: encrypted.toString(),
      iv: iv.toString(CryptoJS.enc.Hex),
    };
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt message');
  }
};

/**
 * Decrypt message content
 */
const decryptMessage = (content, iv) => {
  try {
    // Parse IV from hex
    const ivWordArray = CryptoJS.enc.Hex.parse(iv);
    
    // Decrypt
    const decrypted = CryptoJS.AES.decrypt(content, ENCRYPTION_KEY, {
      iv: ivWordArray,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt message');
  }
};

/**
 * Generate hash for verification
 */
const generateHash = (data) => {
  return CryptoJS.SHA256(data).toString();
};

/**
 * Validate encrypted data integrity
 */
const validateIntegrity = (data, hash) => {
  const computedHash = generateHash(data);
  return computedHash === hash;
};

module.exports = {
  encryptMessage,
  decryptMessage,
  generateHash,
  validateIntegrity,
};
