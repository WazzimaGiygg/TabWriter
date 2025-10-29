import type { AES, enc } from 'crypto-js';

declare global {
  interface Window {
    CryptoJS: {
      AES: typeof AES;
      enc: typeof enc;
    };
    Quill: any;
  }
}

// This empty export is needed to make this file a module.
export {};
