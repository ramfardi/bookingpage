/*
 * A small Canadian flag drawn as SVG. The 🇨🇦 emoji shows as the letters
 * "CA" on Windows, so pages use this instead.
 */
export default function CanadaFlag({ className = "h-3 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 20" className={`inline-block shrink-0 align-[-0.1em] ${className}`} role="img" aria-label="Canada">
      <rect width="40" height="20" fill="#fff" />
      <rect width="10" height="20" fill="#d52b1e" />
      <rect x="30" width="10" height="20" fill="#d52b1e" />
      <polygon
        fill="#d52b1e"
        points="20,3.6 21.2,6.4 22.4,5.8 21.9,9 23.9,6.9 24.3,8.1 26.3,7.7 25.6,10 26.5,10.4 23.3,13 23.7,14.2 20.3,13.7 20.4,17 19.6,17 19.7,13.7 16.3,14.2 16.7,13 13.5,10.4 14.4,10 13.7,7.7 15.7,8.1 16.1,6.9 18.1,9 17.6,5.8 18.8,6.4"
      />
    </svg>
  );
}
