package com.unihelp.message;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.unihelp.message.MessageEncryptor.EncryptedContent;
import java.util.Base64;
import org.junit.jupiter.api.Test;

/** NFR-02: message contents are encrypted with AES-256-GCM and cannot be read or altered without the key. */
class AesGcmMessageEncryptorTest {

    private static final String KEY = Base64.getEncoder().encodeToString(new byte[32]);
    private final AesGcmMessageEncryptor encryptor = new AesGcmMessageEncryptor(KEY);

    @Test
    void decryptReturnsTheOriginalTextIncludingTurkishCharacters() {
        String text = "Şemsiyeni kütüphanede buldum, yarın 14:00'te getirebilirim.";
        EncryptedContent encrypted = encryptor.encrypt(text);
        assertEquals(text, encryptor.decrypt(encrypted));
    }

    @Test
    void ciphertextDoesNotContainThePlainText() {
        EncryptedContent encrypted = encryptor.encrypt("secret meeting point");
        assertFalse(encrypted.ciphertext().contains("secret"));
        assertFalse(new String(Base64.getDecoder().decode(encrypted.ciphertext())).contains("secret"));
    }

    @Test
    void sameTextGetsADifferentIvAndCiphertextEachTime() {
        EncryptedContent first = encryptor.encrypt("hello");
        EncryptedContent second = encryptor.encrypt("hello");
        assertNotEquals(first.iv(), second.iv());
        assertNotEquals(first.ciphertext(), second.ciphertext());
        assertEquals(12, Base64.getDecoder().decode(first.iv()).length);
    }

    @Test
    void tamperedCiphertextIsRejected() {
        EncryptedContent encrypted = encryptor.encrypt("hello");
        byte[] bytes = Base64.getDecoder().decode(encrypted.ciphertext());
        bytes[0] ^= 1;
        EncryptedContent tampered = new EncryptedContent(Base64.getEncoder().encodeToString(bytes), encrypted.iv());
        assertThrows(IllegalStateException.class, () -> encryptor.decrypt(tampered));
    }

    @Test
    void anotherKeyCannotDecrypt() {
        byte[] otherKey = new byte[32];
        otherKey[0] = 1;
        AesGcmMessageEncryptor other = new AesGcmMessageEncryptor(Base64.getEncoder().encodeToString(otherKey));
        EncryptedContent encrypted = encryptor.encrypt("hello");
        assertThrows(IllegalStateException.class, () -> other.decrypt(encrypted));
    }

    @Test
    void missingOrWrongSizedKeyStopsStartup() {
        assertThrows(IllegalStateException.class, () -> new AesGcmMessageEncryptor(""));
        assertThrows(IllegalStateException.class, () -> new AesGcmMessageEncryptor("not base64 !!"));
        String shortKey = Base64.getEncoder().encodeToString(new byte[16]);
        assertThrows(IllegalStateException.class, () -> new AesGcmMessageEncryptor(shortKey));
    }
}
