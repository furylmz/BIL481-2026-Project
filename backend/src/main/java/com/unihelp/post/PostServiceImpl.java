package com.unihelp.post;

import com.unihelp.auth.UserQuery;
import com.unihelp.post.dto.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Validator;
import java.util.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.HtmlUtils;

/** UC2 business rules and the feed/search boundary used by UC3. */
@Service
@Transactional
public class PostServiceImpl implements PostService {
    private final PostRepository posts;
    private final PostImageRepository images;
    private final PostImages storage;
    private final UserQuery users;
    private final Validator validator;
    private final EntityManager em;
    public PostServiceImpl(PostRepository posts, PostImageRepository images, PostImages storage,
                           UserQuery users, Validator validator, EntityManager em) {
        this.posts = posts; this.images = images; this.storage = storage;
        this.users = users; this.validator = validator; this.em = em;
    }
    @Override public PostDetailDto create(Long userId, PostWriteRequest request, MultipartFile image) {
        requireIdentity(userId);
        PostWriteRequest safe = validate(request);
        Post post = posts.save(new Post(userId, safe.category(), safe.subtype(), safe.title(), safe.description(), safe.locationText()));
        attach(post, image);
        return detail(post);
    }
    @Override @Transactional(readOnly = true)
    public PostDetailDto getDetail(Long id, Long userId) {
        requireIdentity(userId);
        Post post = find(id, false);
        if ((post.getStatus() == PostStatus.HIDDEN || post.getStatus() == PostStatus.ARCHIVED) && !post.getAuthorId().equals(userId))
            throw error(HttpStatus.NOT_FOUND, "Post not found");
        return detail(post);
    }
    @Override public PostDetailDto update(Long id, Long userId, PostWriteRequest request, MultipartFile image) {
        Post post = owned(id, userId);
        editable(post);
        PostWriteRequest safe = validate(request);
        post.edit(safe.category(), safe.subtype(), safe.title(), safe.description(), safe.locationText());
        attach(post, image);
        return detail(post);
    }
    @Override public PostDetailDto resolve(Long id, Long userId) {
        Post post = owned(id, userId);
        editable(post);
        if (post.getStatus() != PostStatus.RESOLVED) post.changeStatus(PostStatus.RESOLVED);
        return detail(post);
    }
    @Override public void delete(Long id, Long userId) { remove(findOwned(id, userId)); }

    /** Shared deletion path for owner deletion and authorized admin removal. */
    public void remove(Post post) {
        images.findByPostId(post.getId()).ifPresent(image -> {
            storage.removeAfterCommit(image.getStorageKey()); images.delete(image);
        });
        em.createQuery("delete from Message m where m.conversation.postId = :id").setParameter("id", post.getId()).executeUpdate();
        em.createQuery("delete from Conversation c where c.postId = :id").setParameter("id", post.getId()).executeUpdate();
        em.createQuery("delete from Report r where r.postId = :id").setParameter("id", post.getId()).executeUpdate();
        posts.delete(post);
        posts.flush();
    }
    @Override @Transactional(readOnly = true)
    public PostSummary getPostSummary(Long id) {
        Post post = find(id, false);
        return new PostSummary(id, post.getAuthorId(), post.getTitle(), post.getStatus());
    }
    @Override @Transactional(readOnly = true)
    public Page<PostCardDto> search(PostSearchCriteria c, Pageable paging) {
        PostStatus status = c.status() == null ? PostStatus.ACTIVE : c.status();
        if (status != PostStatus.ACTIVE && status != PostStatus.RESOLVED) throw error(HttpStatus.BAD_REQUEST, "Invalid feed status");
        if (c.from() != null && c.to() != null && c.from().isAfter(c.to())) throw error(HttpStatus.BAD_REQUEST, "Invalid date range");
        Specification<Post> query = (root, q, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            filters.add(cb.equal(root.get("status"), status));
            if (c.category() != null) filters.add(cb.equal(root.get("category"), c.category()));
            if (c.subtype() != null) filters.add(cb.equal(root.get("subtype"), c.subtype()));
            if (c.from() != null) filters.add(cb.greaterThanOrEqualTo(root.get("createdAt"), c.from()));
            if (c.to() != null) filters.add(cb.lessThanOrEqualTo(root.get("createdAt"), c.to()));
            if (c.keyword() != null && !c.keyword().isBlank()) {
                String literal = c.keyword().toLowerCase(Locale.ROOT).replace("!", "!!").replace("%", "!%").replace("_", "!_");
                String pattern = "%" + literal + "%";
                filters.add(cb.or(cb.like(cb.lower(root.get("title")), pattern, '!'), cb.like(cb.lower(root.get("description")), pattern, '!')));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
        Map<Long, String> aliases = new HashMap<>();
        return posts.findAll(query, PageRequest.of(paging.getPageNumber(), 20, Sort.by(Sort.Direction.DESC, "createdAt", "id")))
                .map(post -> new PostCardDto(post.getId(), post.getTitle(), post.getDescription().substring(0, Math.min(160, post.getDescription().length())),
                        post.getCategory(), post.getSubtype(), post.getStatus(), post.getCreatedAt(),
                        aliases.computeIfAbsent(post.getAuthorId(), users::getDisplayAlias)));
    }
    public record ImageContent(byte[] bytes, String mediaType) { }
    @Transactional(readOnly = true)
    public ImageContent image(Long postId, Long userId) {
        getDetail(postId, userId);
        PostImage image = images.findByPostId(postId).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Image not found"));
        return new ImageContent(storage.read(image.getStorageKey()), image.getMediaType());
    }
    private Post owned(Long id, Long userId) { return findOwned(id, userId); }
    private Post findOwned(Long id, Long userId) {
        requireIdentity(userId);
        Post post = find(id, true);
        if (!post.getAuthorId().equals(userId)) throw error(HttpStatus.FORBIDDEN, "Only the author can manage this post");
        return post;
    }
    private Post find(Long id, boolean locked) {
        return (locked ? posts.findLockedById(id) : posts.findById(id)).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Post not found"));
    }
    private void editable(Post post) {
        if (post.getStatus() == PostStatus.HIDDEN || post.getStatus() == PostStatus.ARCHIVED)
            throw error(HttpStatus.CONFLICT, "This post cannot be edited or resolved");
    }
    private void requireIdentity(Long id) {
        if (id == null) throw error(HttpStatus.UNAUTHORIZED, "Authentication required");
    }
    private PostWriteRequest validate(PostWriteRequest r) {
        if (r == null || !validator.validate(r).isEmpty()) throw error(HttpStatus.BAD_REQUEST, "Invalid post fields");
        boolean lost = r.subtype() == PostSubtype.LOST || r.subtype() == PostSubtype.FOUND;
        if ((r.category() == PostCategory.LOST_FOUND) != lost) throw error(HttpStatus.BAD_REQUEST, "Invalid category and subtype combination");
        PostWriteRequest safe = new PostWriteRequest(r.category(), r.subtype(), HtmlUtils.htmlEscape(r.title()),
                HtmlUtils.htmlEscape(r.description()), r.locationText() == null ? null : HtmlUtils.htmlEscape(r.locationText()));
        if (!validator.validate(safe).isEmpty()) throw error(HttpStatus.BAD_REQUEST, "Sanitized text exceeds field limits");
        return safe;
    }
    private void attach(Post post, MultipartFile file) {
        if (file == null) return;
        PostImages.Stored stored = storage.store(file);
        images.findByPostId(post.getId()).ifPresent(old -> {
            storage.removeAfterCommit(old.getStorageKey()); images.delete(old); images.flush();
        });
        images.save(new PostImage(post, stored.key(), stored.mediaType(), stored.size()));
    }
    private PostDetailDto detail(Post post) {
        String imageUrl = images.findByPostId(post.getId()).isPresent() ? "/api/posts/" + post.getId() + "/image" : null;
        return new PostDetailDto(post.getId(), post.getTitle(), post.getDescription(), post.getCategory(), post.getSubtype(), post.getStatus(),
                post.getLocationText(), imageUrl, users.getDisplayAlias(post.getAuthorId()), post.getCreatedAt(), post.getUpdatedAt());
    }
    private ResponseStatusException error(HttpStatus status, String reason) { return new ResponseStatusException(status, reason); }
}
