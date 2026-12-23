export default function BlockBar({ share, leader = false }: { share: number; leader?: boolean }) {
  return (
    <div className="block-bar" aria-hidden="true">
      <span
        className={leader ? 'bg-gold' : 'bg-accent'}
        style={{ transform: `scaleX(${Math.max(0, Math.min(1, share))})` }}
      />
    </div>
  );
}
