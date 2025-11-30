// import React, { useState } from 'react'

// const ERROR_IMG_SRC =
//   'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg=='

// export function ImageWithFallback(props: React.ImgHTMLAttributes<HTMLImageElement>) {
//   const [didError, setDidError] = useState(false)

//   const handleError = () => {
//     setDidError(true)
//   }

//   const { src, alt, style, className, ...rest } = props

//   return didError ? (
//     <div
//       className={`inline-block bg-gray-100 text-center align-middle ${className ?? ''}`}
//       style={style}
//     >
//       <div className="flex items-center justify-center w-full h-full">
//         <img src={ERROR_IMG_SRC} alt="Error loading image" {...rest} data-original-url={src} />
//       </div>
//     </div>
//   ) : (
//     <img src={src} alt={alt} className={className} style={style} {...rest} onError={handleError} />
//   )
// }



// components/figma/ImageWithFallback.tsx
"use client";

import React, { useState } from "react";

type Props = {
  src?: string | null;
  alt?: string;
  className?: string;
  fallbackSrc?: string;
  onClick?: () => void;
  // pass through any img props you want
} & React.ImgHTMLAttributes<HTMLImageElement>;

const DEFAULT_FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300' preserveAspectRatio='xMidYMid slice'>
      <rect width='100%' height='100%' fill='#f3f4f6'/>
      <g transform='translate(40,70)'>
        <rect x='0' y='0' width='320' height='160' rx='12' fill='#fff' stroke='#e5e7eb'/>
        <text x='160' y='88' fill='#9ca3af' font-family='Arial, Helvetica, sans-serif' font-size='18' text-anchor='middle'>Image unavailable</text>
      </g>
    </svg>`
  );

export function ImageWithFallback({ src, alt = "", className = "", fallbackSrc, onClick, ...rest }: Props) {
  const [ errored, setErrored ] = useState(false);
  const realSrc = !errored && src ? src : fallbackSrc || DEFAULT_FALLBACK;

  return (
    // eslint-disable-next-line jsx-a11y/alt-text
    <img
      src={realSrc as string}
      alt={alt}
      className={className}
      onError={() => setErrored(true)}
      onClick={onClick}
      {...rest}
      style={{
        // keep existing style unless user overrides via className
        display: "block",
        width: "100%",
        height: "100%",
        objectFit: (rest as any).style?.objectFit || "cover",
        ...((rest as any).style || {})
      }}
    />
  );
}

export default ImageWithFallback;
