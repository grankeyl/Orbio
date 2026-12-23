import { FC, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";

import * as historyApi from "@/api/services/history.service";

import Styles from "./Activity.module.scss";
import FiltersComponent from "./Components/Filters/Filters";
import HistoryComponent from "./Components/History/History";

const Activity: FC = () => {
  const { filtersActivityData } = useAppStore();

  const activityObserverRef = useRef<HTMLDivElement | null>(null);

  const [activity, setActivity] = useState<any[]>([]);
  const [activityOffset, setActivityOffset] = useState(0);
  const [activityHasMore, setActivityHasMore] = useState(true);
  // тип сделок: фильтр по загруженной ленте
  const [kind, setKind] = useState<"all" | "buy_gift" | "sell_gift" | "withdraw">("all");
  // Рынок / мои сделки (личная история перенесена сюда из профиля)
  const [page, setPage] = useState<"market" | "mine">("market");
  const [mine, setMine] = useState<any[] | null>(null);

  useEffect(() => {
    if (page !== "mine" || mine) return;
    historyApi.myHistory().then((res: any) => {
      const list = res?.type === "success" && Array.isArray(res.data) ? res.data : [];
      setMine([...list].sort((a: any, b: any) => +new Date(b.created_at) - +new Date(a.created_at)));
    }).catch(() => setMine([]));
  }, [page, mine]);

  const source = page === "mine" ? (mine || []) : activity;

  // Защита от дублей: наблюдатель прокрутки и смена фильтров могли запускать запросы одновременно
  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchActivity = async (newOffset = 0, append = false) => {
    if (append && loadingRef.current) return;
    const requestId = append ? requestIdRef.current : ++requestIdRef.current;
    loadingRef.current = true;
  try {
    const response = await historyApi.activity({
      collection: filtersActivityData.collection,
      sort_by: filtersActivityData.sort_by,
      number: filtersActivityData.number,
      limit: 20,
      offset: newOffset
    }) as any;

    if (requestId !== requestIdRef.current) return;

    if (response.type === "success") {
      const data = response.data;
      if (data.length < 20) setActivityHasMore(false);
      setActivity(prev => {
        if (!append) return data;
        const seen = new Set(prev.map((x: any) => x.id));
        return [...prev, ...data.filter((x: any) => !seen.has(x.id))];
      });
      setActivityOffset(newOffset + 20);
    }
  } finally {
    if (requestId === requestIdRef.current) loadingRef.current = false;
  }
  };

  useEffect(() => {
    setActivityOffset(0);
    setActivityHasMore(true);
    fetchActivity(0, false);
  }, [filtersActivityData]);

  useEffect(() => {
    if (!activityObserverRef.current || !activityHasMore) return;

    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && activityHasMore) {
        fetchActivity(activityOffset, true);
      }
    });

    observer.observe(activityObserverRef.current);
    return () => observer.disconnect();
  }, [activityOffset, activityHasMore, activity]);

  return (
    <div className={Styles.Activity}>
      <main>
        <div className={Styles.ActivityInner}>
          <div className={Styles.Pages}>
            <button className={cn(Styles.PagesItem, page === "market" && Styles.Active)} onClick={() => setPage("market")}>Market</button>
            <button className={cn(Styles.PagesItem, page === "mine" && Styles.Active)} onClick={() => setPage("mine")}>My deals</button>
          </div>
          {page === "market" && <FiltersComponent />}
          <div className={Styles.Kinds}>
            {([["all", "All"], ["buy_gift", "Sales"], ["sell_gift", "Listings"], ["withdraw", "Withdrawals"]] as const).map(([key, label]) => (
              <button key={key} className={cn(Styles.KindsItem, kind === key && Styles.Active)} onClick={() => setKind(key)}>
                {label}
              </button>
            ))}
          </div>
          <HistoryComponent
            mine={page === "mine"}
            activity={kind === "all" ? source : source.filter((x: any) => x.type === kind || (kind === "sell_gift" && x.type === "unlisted_gift"))}
          />
          {page === "market" && activityHasMore && <div ref={activityObserverRef} style={{ height: 1 }} />}
        </div>
      </main>
    </div>
  )
}

export default Activity;