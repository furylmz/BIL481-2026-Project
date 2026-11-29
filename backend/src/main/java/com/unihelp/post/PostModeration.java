package com.unihelp.post;

import com.unihelp.post.PostQuery.PostSummary;

/**
 * Post-module boundary for moderation, added for UC4 (T3.9, Design Document §2.2.4 step 4).
 * The report module changes a post's status only through this interface, never through the
 * {@link Post} entity. Both methods must run inside the caller's transaction.
 */
public interface PostModeration {

    /**
     * Loads the post with a row lock ({@code SELECT … FOR UPDATE}) so that parallel reports on
     * the same post are counted one after another. Returns null if the post does not exist.
     */
    PostSummary lockForModeration(Long postId);

    /** ACTIVE/RESOLVED → HIDDEN (FR-26). HIDDEN posts are no longer shown in feed, search or detail. */
    void hide(Long postId);
}
