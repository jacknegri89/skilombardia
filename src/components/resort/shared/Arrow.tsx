interface ArrowProps {
  direction: "left" | "right" | "down";
}

const ROTATION = { right: 0, down: 90, left: 180 } as const;

export function Arrow({ direction }: ArrowProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true" focusable="false">
      <path d="M3 12h17M13 4.5 20.5 12 13 19.5" transform={`rotate(${ROTATION[direction]} 12 12)`} />
    </svg>
  );
}
