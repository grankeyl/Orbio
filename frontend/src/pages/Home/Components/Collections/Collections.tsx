import { FC, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { TelegramModule } from "@/hooks/telegram";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftModel } from "@/utils/gift";

import Styles from "./Collections.module.scss";

// Плитки коллекций: объёмная модель подарка на плитке + подпись снизу. Одно касание = фильтр по коллекции.
const Collections: FC = () => {
  const { appGifts, filtersHomeData, setFiltersHomeData } = useAppStore();

  const selected: string[] = filtersHomeData?.collection || [];
  const list = useMemo(() => (Array.isArray(appGifts) ? appGifts.slice(0, 40) : []), [appGifts]);

  const select = (name: string | null) => {
    try { TelegramModule.useSoftHaptic(); } catch { /* вне Telegram */ }
    setFiltersHomeData({ ...filtersHomeData, collection: name ? [name] : [], model: [] });
  };

  if (list.length === 0) return null;

  return (
    <div className={Styles.Collections}>
      <div className={Styles.CollectionsTrack}>
        <button className={cn(Styles.Tile, selected.length === 0 && Styles.Active)} onClick={() => select(null)}>
          <span className={Styles.TileArt}>
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
              <rect x="3" y="3" width="8.5" height="8.5" rx="2.5" fill="currentColor" />
              <rect x="14.5" y="3" width="8.5" height="8.5" rx="2.5" fill="currentColor" opacity=".55" />
              <rect x="3" y="14.5" width="8.5" height="8.5" rx="2.5" fill="currentColor" opacity=".55" />
              <rect x="14.5" y="14.5" width="8.5" height="8.5" rx="2.5" fill="currentColor" />
            </svg>
          </span>
          <span className={Styles.TileName}>All</span>
        </button>
        {list.map((item: any) => {
          const name = item.info?.gift?.name;
          if (!name) return null;
          const isActive = selected.length === 1 && selected[0] === name;
          return (
            <button key={name} className={cn(Styles.Tile, isActive && Styles.Active)} onClick={() => select(isActive ? null : name)}>
              <span className={Styles.TileArt}>
                <SmartImage src={getGiftModel(name, item.info?.models?.[0]?.name || "")} alt={name} fallback="" />
              </span>
              <span className={Styles.TileName}>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Collections;
