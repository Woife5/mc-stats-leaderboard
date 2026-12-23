import type { Category } from '../types';

export default function CategoryTabs({
  categories,
  active,
  onChange,
}: {
  categories: Category[];
  active: string | undefined;
  onChange: (category: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Statistic category"
      className="thin-scroll -mx-4 flex overflow-x-auto border-b-2 border-border px-4 sm:mx-0 sm:px-0"
    >
      {categories.map(c => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === active}
          onClick={() => onChange(c.id)}
          className="relative min-h-11 shrink-0 cursor-pointer px-3 text-muted transition-colors first:pl-0 after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 after:ease-out-soft first:after:left-0 hover:text-text aria-pressed:text-text aria-pressed:after:scale-x-100"
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
