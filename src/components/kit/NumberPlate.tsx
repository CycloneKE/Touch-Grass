/** A room code painted like the yellow rear plate of a Kenyan vehicle. Size it with a text-* class. */
export function NumberPlate({ code, className = '' }: { code: string; className?: string }) {
  return (
    <span className={`number-plate ${className}`}>
      <span className="number-plate-face">{code}</span>
    </span>
  );
}
