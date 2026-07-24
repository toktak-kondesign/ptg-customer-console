import CryptoJS from "crypto-js";

export class EncryptionServicePTG {
  private readonly secretKey: CryptoJS.lib.WordArray;

  constructor() {
    const key = "89345678901234567890123456789089";
    this.secretKey = CryptoJS.enc.Utf8.parse(key);
  }

  encrypt(value: string): string {
    const iv = CryptoJS.lib.WordArray.random(16);
    const encrypted = CryptoJS.AES.encrypt(value, this.secretKey, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    const combinedData = iv.toString() + ":" + encrypted.toString();
    return this.toBase64Url(btoa(combinedData));
  }

  decrypt(encryptedValue: string): string {
    const base64 = this.fromBase64Url(encryptedValue);
    const combinedData = atob(base64);
    const [ivString, encryptedString] = combinedData.split(":");
    if (!ivString || !encryptedString) {
      throw new Error("Invalid encrypted data format");
    }
    const iv = CryptoJS.enc.Hex.parse(ivString);
    const decrypted = CryptoJS.AES.decrypt(encryptedString, this.secretKey, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  private toBase64Url(base64: string): string {
    return base64
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  private fromBase64Url(base64url: string): string {
    let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
    const padding = base64.length % 4;
    if (padding) {
      base64 += "=".repeat(4 - padding);
    }
    return base64;
  }
}

export const encryptionServicePTG = new EncryptionServicePTG();
