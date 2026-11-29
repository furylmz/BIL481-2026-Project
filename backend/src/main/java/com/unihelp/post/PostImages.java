package com.unihelp.post;

import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import javax.imageio.*;
import javax.imageio.stream.ImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Private local image storage; never trust filenames or the client MIME type alone. */
@Component
public class PostImages {
    public static final long MAX_BYTES = 5_000_000;
    private final Path root;
    public PostImages(@Value("${unihelp.posts.image-directory:./data/post-images}") String directory) {
        root = Path.of(directory).toAbsolutePath().normalize();
    }
    public record Stored(String key, String mediaType, long size) { }
    public Stored store(MultipartFile file) {
        if (file.getSize() == 0) throw bad("Empty image");
        if (file.getSize() > MAX_BYTES) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image exceeds 5 MB");
        String mime = file.getContentType();
        if (!Set.of("image/jpeg", "image/png").contains(mime == null ? "" : mime)) throw bad("Only JPEG and PNG images are supported");
        try (InputStream input = file.getInputStream(); ImageInputStream stream = ImageIO.createImageInputStream(input)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw bad("Invalid image content");
            ImageReader reader = readers.next();
            byte[] clean;
            String format;
            try {
                reader.setInput(stream);
                format = reader.getFormatName().toLowerCase(Locale.ROOT);
                boolean png = format.equals("png"), jpeg = format.equals("jpeg") || format.equals("jpg");
                if (!(png && mime.equals("image/png") || jpeg && mime.equals("image/jpeg"))) throw bad("Image type does not match content");
                if ((long) reader.getWidth(0) * reader.getHeight(0) > 20_000_000) throw bad("Image dimensions too large");
                BufferedImage image = reader.read(0);
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                if (!ImageIO.write(image, png ? "png" : "jpeg", output)) throw bad("Invalid image content");
                clean = output.toByteArray();
            } finally { reader.dispose(); }
            if (clean.length > MAX_BYTES) throw bad("Decoded image exceeds storage limit");
            String key = UUID.randomUUID() + (format.equals("png") ? ".png" : ".jpg");
            Files.createDirectories(root);
            Path target = root.resolve(key);
            Files.write(target, clean, StandardOpenOption.CREATE_NEW);
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override public void afterCompletion(int status) {
                        if (status != STATUS_COMMITTED) remove(key);
                    }
                });
            }
            return new Stored(key, mime, clean.length);
        } catch (IOException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image could not be processed", e); }
    }
    public byte[] read(String key) {
        try { return Files.readAllBytes(safePath(key)); }
        catch (IOException e) { throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found"); }
    }
    public void removeAfterCommit(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) { remove(key); return; }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCommit() { remove(key); }
        });
    }
    private Path safePath(String key) {
        Path result = root.resolve(key).normalize();
        if (!result.getParent().equals(root) || key.contains("/") || key.contains("\\")) throw bad("Invalid image key");
        return result;
    }
    private void remove(String key) {
        try { Files.deleteIfExists(safePath(key)); }
        catch (IOException e) { System.getLogger(PostImages.class.getName()).log(System.Logger.Level.WARNING, "Image cleanup failed for key " + key); }
    }
    private ResponseStatusException bad(String reason) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason); }
}
