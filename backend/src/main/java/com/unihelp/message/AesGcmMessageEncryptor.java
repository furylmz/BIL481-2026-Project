package com.unihelp.message;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * AES-256-GCM implementation of {@link MessageEncryptor} (NFR-02).
 *
 * <ul>
 *   <li>The 256-bit key is read from {@code unihelp.message.encryption-key}, which is bound to the
 *       {@code MESSAGE_ENCRYPTION_KEY} environment variable. It is never stored in the database or in Git.</li>
 *   <li>Every message gets a fresh random 12-byte IV, so the same text never produces the same ciphertext.</li>
 *   <li>GCM appends a 128-bit authentication tag; tampered ciphertext fails to decrypt.</li>
 * </ul>
 * The application refuses to start when the key is missing or is not exactly 32 bytes.
 */
@Component
public class AesGcmMessageEncryptor implements MessageEncryptor {

    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int KEY_LENGTH_BYTES = 32;
    private static final int IV_LENGTH_BYTES = 12;
    private static final int TAG_LENGTH_BITS = 128;

    private final SecretKey key;
    private final SecureRandom random = new SecureRandom();

    public AesGcmMessageEncryptor(@Value("${unihelp.message.encryption-key:}") String base64Key) {
        this.key = new SecretKeySpec(decodeKey(base64Key), "AES");
    }

    @Override
    public EncryptedContent encrypt(String plainText) {
        byte[] iv = new byte[IV_LENGTH_BYTES];
        random.nextBytes(iv);
        try {
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_LENGTH_BITS, iv));
            byte[] cipherText = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            Base64.Encoder encoder = Base64.getEncoder();
            return new EncryptedContent(encoder.encodeToString(cipherText), encoder.encodeToString(iv));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Message encryption failed", e);
        }
    }

    @Override
    public String decrypt(EncryptedContent content) {
        try {
            Base64.Decoder decoder = Base64.getDecoder();
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, key,
                    new GCMParameterSpec(TAG_LENGTH_BITS, decoder.decode(content.iv())));
            byte[] plain = cipher.doFinal(decoder.decode(content.ciphertext()));
            return new String(plain, StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            // Wrong key, corrupted Base64 or a failed authentication tag (tampering).
            throw new IllegalStateException("Message decryption failed", e);
        }
    }

    private static byte[] decodeKey(String base64Key) {
        if (base64Key == null || base64Key.isBlank()) {
            throw new IllegalStateException(
                    "MESSAGE_ENCRYPTION_KEY is not set; generate one with: openssl rand -base64 32");
        }
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(base64Key.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("MESSAGE_ENCRYPTION_KEY must be Base64-encoded", e);
        }
        if (keyBytes.length != KEY_LENGTH_BYTES) {
            throw new IllegalStateException("MESSAGE_ENCRYPTION_KEY must decode to 32 bytes (AES-256), got "
                    + keyBytes.length);
        }
        return keyBytes;
    }
}
