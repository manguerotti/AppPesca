export function FishEasterEgg({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" aria-label="Cerrar easter egg" onClick={onClose} className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm">
      <video src="/fish-easter-egg.webm" autoPlay playsInline onEnded={onClose} className="w-full max-w-md rounded-[2rem] bg-white shadow-2xl" />
    </button>
  );
}
