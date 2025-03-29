/**
 * Utility functions for securely encrypting and decrypting IDs
 * Using a simple obfuscation technique for client-side ID handling
 */

// A secret key only known to the application (should be in .env in production)
const SECRET_KEY = "pms-service-security-key";

/**
 * Encrypts a numeric ID into a secure string
 * @param id The numeric ID to encrypt
 * @returns An encrypted string representation of the ID
 */
export function encryptId(id: number | string): string {
  // Convert to string if it's a number
  const idStr = String(id);
  
  // Simple encoding - in production, use a more secure approach
  // like a proper encryption library with your environment secret
  const encoded = Buffer.from(`${idStr}_${SECRET_KEY}`).toString('base64');
  return encoded;
}

/**
 * Decrypts an encrypted ID back to its original form
 * @param encryptedId The encrypted ID string
 * @returns The original numeric ID
 */
export function decryptId(encryptedId: string): number {
  try {
    // Decode the string
    const decoded = Buffer.from(encryptedId, 'base64').toString('utf-8');
    
    // Remove the secret key suffix
    const originalIdStr = decoded.split('_')[0];
    
    // Return as a number
    return parseInt(originalIdStr, 10);
  } catch (error) {
    console.error("Error decrypting ID:", error);
    return -1; // Return invalid ID on error
  }
}
