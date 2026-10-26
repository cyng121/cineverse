interface AnimatedPlayIconProps {
  className?: string
  variant?: 'white' | 'black'
  size?: number
}

export default function AnimatedPlayIcon({
  className = 'w-5 h-5',
  variant = 'black',
  size = 24,
}: AnimatedPlayIconProps) {
  const isWhite = variant === 'white'
  const strokeColor = isWhite ? '#ffffff' : '#000000'
  const animClass = isWhite ? 'animate-play-draw-white' : 'animate-play-draw-black'

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      width={size}
      height={size}
      className={`overflow-visible shrink-0 ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 7 4.8 C 7 4.1 7.8 3.6 8.4 4.0 L 19.2 11.0 C 19.8 11.4 19.8 12.3 19.2 12.7 L 8.4 19.7 C 7.8 20.1 7 19.6 7 18.9 Z"
        pathLength="100"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animClass}
      />
    </svg>
  )
}
