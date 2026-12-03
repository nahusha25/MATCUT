import React, { useEffect, useState } from "react";
import { Wrench } from "lucide-react";

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  fallbackClassName?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = "",
  loading = "lazy",
  fallbackClassName = "",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={
          fallbackClassName ||
          "flex items-center justify-center text-slate-300 bg-slate-50 w-full h-full"
        }
        role="img"
        aria-label={alt}
      >
        <Wrench className="w-8 h-8" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
