import { categories } from '../../services/reportRepository.js';
import { PotholeIcon, SidewalkIcon, TrashBagIcon, TreeIcon } from '../icons.jsx';

const CATEGORY_VISUALS = [
  { shortLabel: 'Baches', Icon: PotholeIcon },
  { shortLabel: 'Basura', Icon: TrashBagIcon },
  { shortLabel: 'Ramas', Icon: TreeIcon },
  { shortLabel: 'Aceras', Icon: SidewalkIcon },
];

export default function CategoryPicker({ value, onChange, disabled = false }) {
  function handleToggle(categoryValue) {
    if (disabled) return;
    onChange(value === categoryValue ? '' : categoryValue);
  }

  return (
    <div className="rp-category-section">
      <p id="rp-category-heading" className="rp-category-heading">
        Categorías del problema
      </p>
      <div className="rp-category-group" role="group" aria-labelledby="rp-category-heading">
        {categories.map((categoryValue, index) => {
          const visual = CATEGORY_VISUALS[index] || {
            shortLabel: categoryValue.split(/[\s/]+/)[0],
            Icon: PotholeIcon,
          };
          const Icon = visual.Icon;
          const selected = value === categoryValue;

          return (
            <button
              key={categoryValue}
              type="button"
              className={`rp-category-chip ${selected ? 'rp-category-chip-selected' : ''}`}
              disabled={disabled}
              aria-pressed={selected}
              aria-label={`Categoría ${visual.shortLabel}`}
              onClick={() => handleToggle(categoryValue)}
            >
              <Icon size={32} />
              <span className="rp-category-label">{visual.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
