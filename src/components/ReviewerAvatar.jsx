// src/components/ReviewerAvatar.jsx
// ADDED (reviewer photos): the reviewer's profile photo (Google and Facebook reviews carry one) in the same
// circle the app used for the first-letter avatar. Falls back to the letter when there's no photo or the
// image fails to load (expired link, blocked request).
import React, { useState } from "react";

const isSafePhotoUrl = (url) => typeof url === "string" && url.startsWith("https://");

/**
 * @param review       review with customerName / reviewerName and reviewerPhotoUrl
 * @param className    the circle's classes (size, background, shape), same as the old avatar div
 * @param textClassName classes for the fallback letter
 */
export default function ReviewerAvatar({ review, className = "", textClassName = "" }) {
  const [failed, setFailed] = useState(false);
  const name = review?.customerName || review?.reviewerName || "";
  const initial = name.charAt(0).toUpperCase() || "A";
  const photo = review?.reviewerPhotoUrl;
  const showPhoto = isSafePhotoUrl(photo) && !failed;

  return (
    <div className={`${className} relative overflow-hidden`} data-testid="reviewer-avatar">
      {showPhoto ? (
        <img
          src={photo}
          alt=""
          loading="lazy"
          // Google's image host can refuse requests that carry another site's referrer
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover rounded-full"
        />
      ) : (
        <span className={textClassName}>{initial}</span>
      )}
    </div>
  );
}
