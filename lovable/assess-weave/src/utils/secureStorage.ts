// Secure storage utilities with encryption
import CryptoJS from 'crypto-js';

// Storage keys
export const STORAGE_KEYS = {
  ASSESSMENT_DATA: 'assessment_data',
  USER_PREFERENCES: 'user_preferences',
  CHAT_HISTORY: 'chat_history'
} as const;

// Simple encryption key derivation (in production, use proper key management)
const getEncryptionKey = (): string => {
  // Generate a key based on origin and timestamp (for session-based encryption)
  const origin = window.location.origin;
  const sessionId = sessionStorage.getItem('session_id') || Date.now().toString();
  return CryptoJS.SHA256(origin + sessionId).toString();
};

// Encrypt data before storage
export function encryptData(data: any): string {
  try {
    const key = getEncryptionKey();
    const jsonString = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonString, key).toString();
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt data');
  }
}

// Decrypt data after retrieval
export function decryptData<T>(encryptedData: string): T | null {
  try {
    const key = getEncryptionKey();
    const bytes = CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedData);
  } catch (error) {
    console.error('Decryption failed:', error);
    return null;
  }
}

// Secure localStorage wrapper
export const secureStorage = {
  setItem: (key: string, value: any): void => {
    try {
      const encrypted = encryptData(value);
      localStorage.setItem(key, encrypted);
    } catch (error) {
      console.error('Failed to store data securely:', error);
    }
  },

  getItem: <T>(key: string): T | null => {
    try {
      const encrypted = localStorage.getItem(key);
      if (!encrypted) return null;
      return decryptData<T>(encrypted);
    } catch (error) {
      console.error('Failed to retrieve data securely:', error);
      return null;
    }
  },

  removeItem: (key: string): void => {
    localStorage.removeItem(key);
  },

  clear: (): void => {
    localStorage.clear();
  }
};

// Cookie security utilities
export const secureCookies = {
  set: (name: string, value: string, options: {
    maxAge?: number;
    secure?: boolean;
    httpOnly?: boolean;
    sameSite?: 'strict' | 'lax' | 'none';
    path?: string;
  } = {}): void => {
    const {
      maxAge = 60 * 60 * 24 * 7, // 7 days default
      secure = window.location.protocol === 'https:',
      sameSite = 'lax',
      path = '/'
    } = options;

    let cookieString = `${name}=${encodeURIComponent(value)}`;
    cookieString += `; path=${path}`;
    cookieString += `; max-age=${maxAge}`;
    cookieString += `; samesite=${sameSite}`;
    
    if (secure) {
      cookieString += '; secure';
    }

    document.cookie = cookieString;
  },

  get: (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      const cookieValue = parts.pop()?.split(';').shift();
      return cookieValue ? decodeURIComponent(cookieValue) : null;
    }
    return null;
  },

  remove: (name: string, path: string = '/'): void => {
    document.cookie = `${name}=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
};

// Data validation before storage
export function validateStorageData(data: any, type: 'assessment' | 'preferences' | 'chat'): boolean {
  if (!data || typeof data !== 'object') {
    return false;
  }

  switch (type) {
    case 'assessment':
      return Array.isArray(data) && data.every(item => 
        item.id && 
        typeof item.existence === 'number' && 
        typeof item.execution === 'number'
      );
    
    case 'preferences':
      return typeof data === 'object' && !Array.isArray(data);
    
    case 'chat':
      return Array.isArray(data) && data.every(msg => 
        msg.id && 
        msg.content && 
        msg.sender
      );
    
    default:
      return false;
  }
}