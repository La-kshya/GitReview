import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export class TokenEncryption {
    private readonly key: Buffer;

    constructor(hexKey: string) {
        this.key = Buffer.from(hexKey, 'hex');
        if (this.key.length !== 32) {
            throw new Error('DATA_ENCRYPTION_KEY must contain exactly 32 bytes');
        }
    }

    encrypt(value: string): string {
        const iv = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', this.key, iv);
        const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
        const tag = cipher.getAuthTag();
        return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
    }

    decrypt(value: string): string {
        const [ivValue, tagValue, encryptedValue] = value.split('.');
        if (!ivValue || !tagValue || !encryptedValue) {
            throw new Error('Stored access token is malformed');
        }

        const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(ivValue, 'base64'));
        decipher.setAuthTag(Buffer.from(tagValue, 'base64'));
        return Buffer.concat([
            decipher.update(Buffer.from(encryptedValue, 'base64')),
            decipher.final()
        ]).toString('utf8');
    }
}
