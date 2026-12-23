import { FC, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { TelegramModule } from "@/hooks/telegram";

import Styles from "./Sort.module.scss";

interface SortProps {
  isActive: boolean;
  onToggle: () => void;
}

const OPTIONS: { key: string; title: string; hint: string }[] = [
  { key: "latest", title: "Latest", hint: "Newest first" },
  { key: "price_low_to_high", title: "Price, Low to High", hint: "Cheapest first" },
  { key: "price_high_to_low", title: "Price, High to Low", hint: "Most expensive first" },
  { key: "random", title: "Random", hint: "Shuffled" },
];

// Выбор сортировки: переключатели (radio) и кнопка «Apply». Выбор применяется только по кнопке.
const Sort: FC<SortProps> = ({ isActive, onToggle }) => {
  const { filtersHomeData, setFiltersHomeData } = useAppStore();
  const current = filtersHomeData.sort_by || "latest";
  const [pending, setPending] = useState<string>(current);

  // при каждом открытии шторки показываем текущую сортировку
  useEffect(() => {
    if (isActive) setPending(current);
  }, [isActive, current]);

  const apply = () => {
    try { TelegramModule.useSoftHaptic(); } catch { /* вне Telegram */ }
    setFiltersHomeData({
      collection: filtersHomeData.collection,
      model: filtersHomeData.model,
      sort_by: pending,
      from_price: filtersHomeData.from_price,
      to_price: filtersHomeData.to_price,
      number: filtersHomeData.number,
    });
    onToggle();
  };

  return (
    <div className={cn(Styles.Sort, isActive && Styles.Active)}>
      <div className={Styles.SortList} role="radiogroup" aria-label="Sort by">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            role="radio"
            aria-checked={pending === o.key}
            className={cn(Styles.SortRow, pending === o.key && Styles.Selected)}
            onClick={() => setPending(o.key)}
          >
            <span className={Styles.SortRadio}><i /></span>
            <span className={Styles.SortText}>
              <b>{o.title}</b>
              <small>{o.hint}</small>
            </span>
          </button>
        ))}
      </div>

      <button className={Styles.SortApply} onClick={apply} disabled={pending === current}>
        <span>Apply</span>
      </button>
    </div>
  );
};

export default Sort;
