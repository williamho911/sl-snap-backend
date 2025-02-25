import { Injectable } from '@nestjs/common';
import { ApiConfigService } from './api-config.service';
import CryptoJS from 'crypto-js';

@Injectable()
export class EncryptionService {
  constructor(private readonly config: ApiConfigService) {}

  encrypt(data: object | string) {
    try {
      const jsonString =
        typeof data === 'object' ? JSON.stringify(data) : String(data);
      const { secretKey } = this.config.encryptionConfig;
      return CryptoJS.AES.encrypt(
        JSON.stringify(jsonString),
        secretKey,
      ).toString();
    } catch (ex) {
      throw new Error('unable to encrypt data');
    }
  }

  decrypt(encryptedData: string) {
    try {
      const { secretKey } = this.config.encryptionConfig;
      const decrypted = CryptoJS.AES.decrypt(encryptedData, secretKey).toString(
        CryptoJS.enc.Utf8,
      );
      return JSON.parse(decrypted);
    } catch (ex) {
      console.log(ex);
      throw new Error('unable to decrypt message');
    }
  }
}
