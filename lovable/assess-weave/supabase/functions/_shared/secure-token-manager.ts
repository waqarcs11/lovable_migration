// Utility functions for encrypting/decrypting sensitive data
// Uses AES-GCM encryption with Web Crypto API

export class SecureTokenManager {
  private static async getEncryptionKey(): Promise<CryptoKey> {
    const keyString = Deno.env.get('JIRA_TOKEN_ENCRYPTION_KEY');
    if (!keyString) {
      throw new Error('Encryption key not configured');
    }
    
    // Convert base64 key to ArrayBuffer
    const keyData = Uint8Array.from(atob(keyString), c => c.charCodeAt(0));
    
    return await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }

  static async encryptToken(token: string): Promise<string> {
    try {
      const key = await this.getEncryptionKey();
      const encoder = new TextEncoder();
      const data = encoder.encode(token);
      
      // Generate a random IV for each encryption
      const iv = crypto.getRandomValues(new Uint8Array(12));
      
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        data
      );
      
      // Combine IV and encrypted data
      const combined = new Uint8Array(iv.length + encrypted.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(encrypted), iv.length);
      
      // Return base64 encoded result
      return btoa(String.fromCharCode(...combined));
    } catch (error) {
      console.error('Token encryption failed:', error);
      throw new Error('Failed to encrypt token');
    }
  }

  static async decryptToken(encryptedToken: string): Promise<string> {
    try {
      const key = await this.getEncryptionKey();
      
      // Decode base64
      const combined = Uint8Array.from(atob(encryptedToken), c => c.charCodeAt(0));
      
      // Extract IV and encrypted data
      const iv = combined.slice(0, 12);
      const encrypted = combined.slice(12);
      
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );
      
      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch (error) {
      console.error('Token decryption failed:', error);
      throw new Error('Failed to decrypt token');
    }
  }

  // Generate a new encryption key (for initial setup)
  static async generateEncryptionKey(): Promise<string> {
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    
    const exported = await crypto.subtle.exportKey('raw', key);
    return btoa(String.fromCharCode(...new Uint8Array(exported)));
  }
}