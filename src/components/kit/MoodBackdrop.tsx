/**
 * The lights behind the glass. They take their colours from the current mood and do not move,
 * so the frosted panels stay cheap to draw on slow TV browsers.
 */
export function MoodBackdrop() {
  return (
    <div className="mood-backdrop" aria-hidden="true">
      <span className="mood-orb mood-orb-a" />
      <span className="mood-orb mood-orb-b" />
      <span className="mood-orb mood-orb-c" />
    </div>
  );
}
