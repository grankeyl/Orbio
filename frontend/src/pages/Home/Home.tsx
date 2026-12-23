import { FC, useEffect, useState, useRef } from "react";
import { useAppStore } from "@/stores/app.store";
import * as marketApi from "@/api/services/market.service";
import Styles from "./Home.module.scss";
import FiltersComponent from "./Components/Filters/Filters";
import GiftsComponent from "./Components/Gifts/Gifts";
import Collections from "./Components/Collections/Collections";

// До 3 попыток с паузой: токен входа или сеть могут быть не готовы в первую секунду
const withRetry = async <T,>(fn: () => Promise<T>, tries = 3): Promise<T | undefined> => {
  for (let i = 0; i < tries; i++) {
    try {
      const res: any = await fn();
      if (res?.type === "success") return res;
    } catch { /* повтор */ }
    await new Promise((r) => setTimeout(r, 700 * (i + 1)));
  }
  return undefined;
};

const Home: FC = () => {
  const { filtersHomeData, appFloors } = useAppStore();
  const onSale = Object.values(appFloors || {}).reduce((sum: number, x: any) => sum + (x?.count || 0), 0);

  const giftsObserverRef = useRef<HTMLDivElement | null>(null);

  const [gifts, setGifts] = useState<any[]>([]);
  const [giftsOffset, setGiftsOffset] = useState(0);
  const [giftsHasMore, setGiftsHasMore] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // Защита от дублей: наблюдатель прокрутки и смена фильтров могли запускать запросы одновременно
  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchGifts = async (newOffset = 0, append = false) => {
    if (append && loadingRef.current) return;
    const requestId = append ? requestIdRef.current : ++requestIdRef.current;
    loadingRef.current = true;
  try {
    const response = await withRetry(() => marketApi.gifts({
      limit: 20,
      offset: newOffset,
      collection: filtersHomeData.collection,
      model: filtersHomeData.model,
      sort_by: filtersHomeData.sort_by,
      from_price: filtersHomeData.from_price,
      to_price: filtersHomeData.to_price,
      number: filtersHomeData.number,
    })) as any;

    if (requestId !== requestIdRef.current) return;

    if (!response || response.type !== "success") { setLoadFailed(true); return; }
    setLoadFailed(false);

    if (response.type === "success") {
      const data = response.data;
      if (data.length < 20) setGiftsHasMore(false);
      setGifts(prev => {
        if (!append) return data;
        const seen = new Set(prev.map((x: any) => x.id));
        return [...prev, ...data.filter((x: any) => !seen.has(x.id))];
      });
      setGiftsOffset(newOffset + 20);
      setIsLoaded(true);
    }
  } finally {
    if (requestId === requestIdRef.current) loadingRef.current = false;
  }
  };

  useEffect(() => {
    setGiftsOffset(0);
    setGiftsHasMore(true);
    fetchGifts(0, false);
  }, [filtersHomeData]);

  useEffect(() => {
    if (!giftsObserverRef.current || !giftsHasMore) return;

    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && giftsHasMore) {
        fetchGifts(giftsOffset, true);
      }
    });

    observer.observe(giftsObserverRef.current);
    return () => observer.disconnect();
  }, [giftsOffset, giftsHasMore, gifts]);

  return (
    <div className={Styles.Home}>
      <main>
        <div className={Styles.HomeInner}>
          <Collections />
          <FiltersComponent />
          <div className={Styles.HomeSection}>
            <h2>Gifts on sale</h2>
            {onSale > 0 && <span>{onSale}</span>}
          </div>
          {loadFailed && !isLoaded ? (
            <div className={Styles.HomeError}>
              <p>Couldn't load gifts</p>
              <button onClick={() => { setLoadFailed(false); fetchGifts(0, false); }}>Try again</button>
            </div>
          ) : (
            <GiftsComponent gifts={gifts} isLoaded={isLoaded} />
          )}
          {giftsHasMore && <div ref={giftsObserverRef} style={{ height: 1 }} />}
        </div>
      </main>
    </div>
  );
};

export default Home;