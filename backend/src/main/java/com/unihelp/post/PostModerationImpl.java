package com.unihelp.post;

import com.unihelp.post.PostQuery.PostSummary;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Implementation of the moderation boundary used by the report module (UC4). */
@Component
public class PostModerationImpl implements PostModeration {

    private final PostRepository postRepository;

    public PostModerationImpl(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public PostSummary lockForModeration(Long postId) {
        return postRepository.findByIdForUpdate(postId)
                .map(post -> new PostSummary(post.getId(), post.getAuthorId(), post.getTitle(), post.getStatus()))
                .orElse(null);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void hide(Long postId) {
        Post post = postRepository.findByIdForUpdate(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        post.hide();
    }
}
