import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { buildUrl, API_ENDPOINTS } from '../../config/api';
// ADDED (popups)
import { toast } from 'sonner';
import InlineError from '../common/InlineError';
import { friendlyError } from '../../utils/friendlyError';

const ReviewForm = React.memo(({ businessId, token, fetchBusinesses, fetchMetrics }) => {
  const [localRating, setLocalRating] = useState("");
  const [localComment, setLocalComment] = useState("");
  const [formError, setFormError] = useState(""); // ADDED (popups)

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!localRating || !localComment) {
        setFormError("Pick a rating and write a comment."); // CHANGED (popups): inline instead of a browser alert
        return;
      }
      setFormError("");

      try {
        await axios.post(
          buildUrl(API_ENDPOINTS.REVIEWS.MANUAL(businessId)),
          { rating: localRating, comment: localComment },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setLocalRating("");
        setLocalComment("");
        toast.success("Review added"); // CHANGED (popups): toast instead of a browser alert
        fetchBusinesses();
        fetchMetrics();
      } catch (err) {
        console.error("Error submitting review:", err);
        setFormError(friendlyError(err, "Couldn't add this review. Try again.")); // CHANGED (popups)
      }
    },
    [businessId, localRating, localComment, token, fetchBusinesses, fetchMetrics]
  );

  return (
    <div
      id={`review-form-${businessId}`}
      className="bg-gray-50 rounded-lg p-3 sm:p-4 mb-4"
    >
      <h5 className="text-sm font-semibold text-gray-900 mb-3">
        Add Manual Review
      </h5>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col sm:grid sm:grid-cols-4 gap-2 sm:gap-3">
          <select
            name="rating"
            value={localRating}
            onChange={(e) => setLocalRating(e.target.value)}
            required
            className="w-full p-2.5 sm:p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 text-sm sm:text-base"
          >
            <option value="">Rating</option>
            <option value="5">5 ⭐</option>
            <option value="4">4 ⭐</option>
            <option value="3">3 ⭐</option>
            <option value="2">2 ⭐</option>
            <option value="1">1 ⭐</option>
          </select>
          <input
            type="text"
            name="comment"
            placeholder="Review comment..."
            value={localComment}
            onChange={(e) => setLocalComment(e.target.value)}
            required
            className="w-full sm:col-span-2 p-2.5 sm:p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 text-sm sm:text-base"
          />
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white px-4 py-2.5 sm:py-2 rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5 whitespace-nowrap"
          >
            Add Review
          </button>
        </div>
        <InlineError message={formError} className="mt-2" /> {/* ADDED (popups) */}
      </form>
    </div>
  );
});

export default ReviewForm;