import { TokenEncryption } from '../src/utils/encryption.js';

describe('TokenEncryption', () => {
    const encryption = new TokenEncryption(
        '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
    );

    it('encrypts and decrypts access tokens', () => {
        const encrypted = encryption.encrypt('github-token');

        expect(encrypted).not.toContain('github-token');
        expect(encryption.decrypt(encrypted)).toBe('github-token');
    });

    it('rejects malformed encrypted values', () => {
        expect(() => encryption.decrypt('invalid')).toThrow('malformed');
    });
});
