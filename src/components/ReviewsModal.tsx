import React, { useEffect, useState } from 'react';
import { MessageSquare, Star, X } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Product, Review, User } from '../lib/types';

export function resolveReviewerName(review: Review, currentUser?: User | null): string {
  if (review.userName && review.userName.trim()) return review.userName.trim();
  if (currentUser && review.userId === currentUser.user_id && currentUser.name) {
    return currentUser.name;
  }
  if (!review.userId) return 'Verified Buyer';
  const match = review.userId.match(/^uid0*(\d+)$/i);
  if (match) return `Customer #${match[1]}`;
  return review.userId;
}

export function ReviewsModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { user, isAuthenticated, toast } = useApp();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getReviews(product.product_id);
      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [product.product_id]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    if (!isAuthenticated || !user) {
      toast('Please sign in to post a review.');
      return;
    }
    try {
      await api.addReview({
        productId: product.product_id,
        userId: user.user_id,
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setRating(5);
      toast('Review posted. Thank you!');
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to post review.');
    }
  };

  const submitReply = async (reviewId: string) => {
    const text = (replyText[reviewId] || '').trim();
    if (!text) return;
    if (!isAuthenticated || !user) {
      toast('Please sign in to reply.');
      return;
    }
    try {
      await api.addReply(reviewId, {
        userId: user.user_id,
        userName: user.name,
        comment: text,
      });
      setReplyText((prev) => ({ ...prev, [reviewId]: '' }));
      toast('Reply added.');
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to post reply.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 18 }}>
          <div>
            <span className="badge" style={{ marginBottom: 6 }}>Customer Reviews</span>
            <h3 className="font-serif" style={{ margin: 0, fontSize: '1.35rem' }}>{product.name}</h3>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submitReview} className="panel-sm glass-light" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 600, marginRight: 6 }}>Your Rating:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                aria-label={`${n} stars`}
              >
                <Star size={19} fill={n <= rating ? '#23140e' : 'none'} color="#23140e" />
              </button>
            ))}
          </div>
          <textarea
            id="review-comment"
            name="reviewComment"
            className="textarea"
            rows={2}
            placeholder={isAuthenticated ? 'Share how it tasted...' : 'Sign in to write a review...'}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={!isAuthenticated}>
              Post Review
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '16px 0' }}>Loading reviews...</p>
          ) : error ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '16px 0' }}>{error}</p>
          ) : reviews.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '16px 0' }}>
              No reviews yet — be the first to taste and review!
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r.reviewId} className="panel-sm glass-light">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: '0.9rem' }}>{resolveReviewerName(r, user)}</strong>
                  <span style={{ display: 'inline-flex', gap: 2 }}>
                    {Array.from({ length: r.rating || 0 }).map((_, i) => (
                      <Star key={i} size={13} fill="#23140e" color="#23140e" />
                    ))}
                  </span>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--cocoa-soft)' }}>{r.comment}</p>
                {r.replies && r.replies.length > 0 && (
                  <div style={{ borderLeft: '2px solid var(--cream-line)', paddingLeft: 12, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                    {r.replies.map((rep, idx) => (
                      <div key={rep.replyId || idx} style={{ fontSize: '0.82rem' }}>
                        <strong>{rep.userName || rep.userId}:</strong> {rep.comment}
                      </div>
                    ))}
                  </div>
                )}
                {isAuthenticated && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id={`reply-${r.reviewId}`}
                      name={`reply-${r.reviewId}`}
                      className="input"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      placeholder="Add a reply..."
                      value={replyText[r.reviewId] || ''}
                      onChange={(e) => setReplyText((prev) => ({ ...prev, [r.reviewId]: e.target.value }))}
                    />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => submitReply(r.reviewId)}>
                      <MessageSquare size={14} /> Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
