import React, { useState } from 'react';
import { X, Send, Star, ExternalLink } from 'lucide-react';
import axios from 'axios';
import { buildUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';
import ReviewerAvatar from "./ReviewerAvatar"; // ADDED (reviewer photos)
// ADDED (popups)
import { toast } from 'sonner';
import InlineError from './common/InlineError';
import { friendlyError } from '../utils/friendlyError';

/**
 * Modal for replying to customer reviews
 * - Google reviews: Post directly via API
 * - Facebook reviews: Direct user to Facebook (API doesn't support replies)
 * - Reputul reviews: Post directly to database
 */
// ADDED (Facebook replies): the review's Facebook link, only if it really is an https Facebook URL
export const facebookReviewLink = (review) => {
  const url = review?.sourceReviewUrl;
  if (typeof url !== 'string') return null;
  return /^https:\/\/(www\.|m\.)?facebook\.com\//.test(url) ? url : null;
};

const ReplyReviewModal = ({ review, business, onClose, onReplySuccess }) => {
  const { token } = useAuth();
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  // ADDED (Facebook replies): the Page's current reply was written on Facebook, which Reputul isn't allowed to edit
  const [notEditable, setNotEditable] = useState(false);
  const [replyError, setReplyError] = useState(''); // ADDED (popups): shown under the reply box

  // Check if this is Facebook (requires external reply)
  const isFacebookReview = review.source?.toLowerCase() === 'facebook';
  
  // Check if this is Google (can reply via API)
  const isGoogleReview = ['google_my_business', 'google'].includes(
    review.source?.toLowerCase()
  );

  // ADDED (Facebook reviews): Facebook reviews synced with the story id can be answered from Reputul as the Page.
  // Older ones (synced before the reconnect) still send the owner to Facebook.
  const isFacebookDirect = isFacebookReview && review.canReplyOnPlatform === true;
  const platformLabel = isGoogleReview ? 'Google' : isFacebookDirect ? 'Facebook' : null;

  // Get Facebook info for external redirect
  const getFacebookInfo = () => {
    return {
      name: 'Facebook',
      // CHANGED (Facebook replies): the review's own Facebook link (opens that recommendation with the Page's reply
      // under it, ready to edit); otherwise the Page's reviews; otherwise Facebook itself
      url: facebookReviewLink(review) ||
        (business?.facebookPageId ? `https://www.facebook.com/${business.facebookPageId}/reviews` : 'https://www.facebook.com/'),
      // CHANGED (Facebook reviews): replying from Reputul works once Facebook is reconnected
      message: 'Reconnect Facebook in Settings to reply from Reputul, or reply directly on Facebook.',
    };
  };

  const facebookInfo = getFacebookInfo();

  // Quick reply templates
  const templates = [
    "Thank you so much for your wonderful review! We're thrilled to hear you had a great experience with us. 😊",
    "We really appreciate you taking the time to share your feedback. It means the world to our team!",
    "Thank you for choosing us! We look forward to serving you again soon. 🙏",
    "We're sorry to hear about your experience. Please contact us directly so we can make this right.",
  ];

  // Handle send reply (for Google and internal reviews)
  // CHANGED (Facebook replies): asNewReply posts a fresh Facebook comment instead of editing the current reply
  const handleSendReply = async (asNewReply = false) => {
    // CHANGED (popups): inline under the reply box instead of a browser alert
    if (!replyText.trim()) {
      setReplyError('Write a reply first.');
      return;
    }
    setReplyError('');

    setSending(true);

    try {
      const response = await axios.post(
        buildUrl(`/api/v1/reviews/${review.id}/reply`),
        asNewReply ? { responseText: replyText, asNewReply: true } : { responseText: replyText },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Check if it was posted to the platform
      if (response.data.postedToPlatform) {
        // CHANGED (Facebook reviews): name the platform the reply went to
        // CHANGED (popups): toast instead of a browser alert
        toast.success(`Reply posted to ${platformLabel || 'the review site'}`);
      } else {
        toast.success('Reply saved in Reputul');
      }
      
      onReplySuccess();

    } catch (error) {
      console.error('Error posting reply:', error);

      // ADDED (Facebook replies): offer to post as a new reply instead of a dead-end error
      if (error.response?.data?.code === 'REPLY_NOT_EDITABLE') {
        setNotEditable(true);
        return;
      }
      
      // Show more specific error message
      // CHANGED (popups): inline under the reply box; the server's sentence only, never a bare code
      setReplyError(friendlyError(error, "Couldn't post your reply. Try again."));
    } finally {
      setSending(false);
    }
  };

  // CHANGED (Facebook replies): "Go to Facebook" / "Edit on Facebook" are now real links (see facebookInfo.url)

  // Render stars
  const renderStars = (rating) => {
    return (
      <div className="flex items-center space-x-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={16}
            className={star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
          />
        ))}
      </div>
    );
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white flex items-center justify-between p-6 border-b border-gray-200 z-10">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Reply to Review</h2>
              <p className="text-sm text-gray-600">
                Respond to {review.customerName || 'this customer'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Original Review */}
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 mb-6">
              <div className="flex items-start gap-3 mb-3">
                {/* CHANGED (reviewer photos): photo when available, else the first letter */}
                <ReviewerAvatar review={review} className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0" textClassName="text-sm font-bold text-blue-700" />
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {review.customerName || 'Anonymous'}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {renderStars(review.rating)}
                    <span className="text-sm text-gray-500">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
              
              {review.comment && (
                <p className="text-gray-700 leading-relaxed">
                  {review.comment}
                </p>
              )}
            </div>

            {/* Facebook Review - Go to Site */}
            {/* CHANGED (Facebook reviews): only when we can't reply from Reputul */}
            {isFacebookReview && !isFacebookDirect ? (
              <div>
                {/* Info Message */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-blue-900 mb-1">
                        Reply directly on Facebook
                      </h3>
                      <p className="text-sm text-blue-800">
                        {facebookInfo.message}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Existing Reply (if any) */}
                {review.platformResponse && (
                  <div className="bg-green-50 rounded-lg border border-green-200 p-4 mb-6">
                    <p className="text-sm font-medium text-green-900 mb-2 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      You've already replied to this review:
                    </p>
                    <p className="text-sm text-green-800">
                      {review.platformResponse}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    Close
                  </button>
                  <a
                    href={facebookInfo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <ExternalLink size={20} aria-hidden="true" />
                    Go to Facebook
                  </a>
                </div>
              </div>
            ) : (
              /* Google & Internal Reviews - Direct Reply */
              <div>
                {/* Existing Reply (if any) */}
                {review.platformResponse && (
                  <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 mb-6">
                    <p className="text-sm font-medium text-blue-900 mb-2">
                      Current Response:
                    </p>
                    <p className="text-sm text-blue-800">
                      {review.platformResponse}
                    </p>
                  </div>
                )}

                {/* Quick Reply Templates */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quick Reply Templates
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {templates.map((template, index) => (
                      <button
                        key={index}
                        onClick={() => setReplyText(template)}
                        className="text-left px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-blue-500 transition-colors"
                      >
                        {template}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reply Text Area */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Reply
                  </label>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your reply here..."
                    aria-describedby={replyError ? 'reply-review-error' : undefined} // ADDED (popups)
                    rows={6}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                  <InlineError id="reply-review-error" message={replyError} className="mt-2" /> {/* ADDED (popups) */}
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-sm text-gray-500">
                      {replyText.length} characters
                    </p>
                    {replyText.length > 500 && (
                      <p className="text-sm text-orange-600">
                        Consider keeping replies concise
                      </p>
                    )}
                  </div>
                </div>

                {/* Info Message - Different for Google vs Internal */}
                {isGoogleReview ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-green-900">
                      <strong>✓ This will post directly to Google:</strong> Your reply will appear 
                      on your Google Business Profile where customers can see it.
                    </p>
                  </div>
                ) : isFacebookDirect ? (
                  /* ADDED (Facebook reviews) */
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-green-900">
                      <strong>✓ This will post directly to Facebook:</strong> Your reply appears under the
                      recommendation, posted as your Page.
                      {review.platformResponse ? ' It replaces your current reply.' : ''}
                    </p>
                  </div>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-yellow-900">
                      <strong>Tip:</strong> Keep replies professional, friendly, and concise. 
                      Thank positive reviews and address concerns in negative reviews.
                    </p>
                  </div>
                )}

                {/* ADDED (Facebook replies): current reply was written on Facebook and can't be edited from Reputul */}
                {notEditable && (
                  <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-amber-900 mb-3">
                      <strong>Your current reply was written on Facebook,</strong> so Facebook only lets you change it
                      there. You can post this as a new reply instead; it will appear below your current one.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSendReply(true)}
                        disabled={sending}
                        className="px-3 py-1.5 bg-amber-600 text-white text-sm rounded-lg font-medium hover:bg-amber-700 disabled:bg-gray-400"
                      >
                        Post as a new reply
                      </button>
                      <a
                        href={facebookInfo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 border border-amber-300 text-amber-900 text-sm rounded-lg font-medium hover:bg-amber-100 flex items-center gap-1"
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                        Edit on Facebook
                      </a>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleSendReply(false)}
                    disabled={sending || !replyText.trim()}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {sending ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        Posting...
                      </>
                    ) : (
                      <>
                        <Send size={20} />
                        {platformLabel ? `Post to ${platformLabel}` : 'Post Reply'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReplyReviewModal;