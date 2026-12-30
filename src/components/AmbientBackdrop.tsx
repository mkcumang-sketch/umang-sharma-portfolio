/**
 * Flat #050505 architectural backdrop — zero decorative gradients, blurs, or idle loops.
 */
export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      <div className="cmd-dot-grid absolute inset-0 opacity-60" />
    </div>
  );
}
