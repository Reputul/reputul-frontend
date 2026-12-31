// ADDED (logo storage): a logo that shows something sensible when its picture can't be loaded. Logos uploaded before
// they were kept in the database may be gone.
import { useState } from "react";

export default function LogoImage({ src, alt, fallback = null, onMissing, ...rest }) {
  const [missing, setMissing] = useState(null); // the address that failed, so a new upload is tried again
  if (!src || missing === src) return fallback;
  return (
    <img
      src={src}
      alt={alt}
      onError={() => {
        setMissing(src);
        onMissing?.(src);
      }}
      {...rest}
    />
  );
}
