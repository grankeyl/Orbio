import { FC, useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { ChevroneIcon, SearchIcon } from "@/components/Icons";
import { getNameSortFilter } from "@/utils/filter";

import Styles from "./Filters.module.scss";
import Collection from "./Collection/Collection";
import Sort from "./Sort/Sort";
import Sheet from "@/components/Sheet/Sheet";

const Filters: FC = () => {
  const { filtersActivityData, setFiltersActivityData } = useAppStore();
  
  const [activeDropdown, setActiveDropdown] = useState<"collection" | "model" | "sort" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [collectionsValue, setCollectionsValue] = useState<any>();
  const [sortValue, setSortValue] = useState<any>("latest");
  const [numberValue, setNumberValue] = useState<number>(0);

  const toggleDropdown = (key: "collection" | "model" | "sort") => {
    setActiveDropdown((prev) => (prev === key ? null : key));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
      }
    };

    void handleClickOutside;
    return () => {
    };
  }, []);

  useEffect(() => {
    setCollectionsValue(filtersActivityData.collection);
    setSortValue(filtersActivityData.sort_by);
  }, [filtersActivityData]);

  useEffect(() => {
    setTimeout(() => {
      if (numberValue === 0) {
        setFiltersActivityData({ 
          collection: filtersActivityData.collection,
          sort_by: sortValue,
          number: null,
        });
        return;
      }

      setFiltersActivityData({ 
        collection: filtersActivityData.collection,
        sort_by: sortValue,
        number: numberValue,
      });
    }, 340);
  }, [numberValue]);

  // Компактная панель (как на главной): поиск + сортировка, ниже чип коллекции
  return (
    <div className={Styles.Filters} ref={containerRef}>
      <div className={Styles.Bar}>
        <label className={Styles.Search}>
          <SearchIcon />
          <input
            type="text"
            inputMode="numeric"
            placeholder="Search by number"
            onChange={(e) => setNumberValue(Number(e.target.value.replace(/\D/g, "")))}
            value={numberValue === 0 ? "" : numberValue}
          />
        </label>

        <button
          className={cn(Styles.IconButton, activeDropdown === "sort" && Styles.Active)}
          onClick={() => toggleDropdown("sort")}
          aria-label={getNameSortFilter(sortValue)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 3.5v13M6 16.5l-3-3M6 16.5l3-3M14 16.5v-13M14 3.5l-3 3M14 3.5l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className={Styles.Chips}>
        <button
          className={cn(Styles.Chip, collectionsValue?.length > 0 && Styles.Selected)}
          onClick={() => toggleDropdown("collection")}
        >
          <p>{(collectionsValue?.length && collectionsValue.join(", ")) || "All collections"}</p>
          <ChevroneIcon />
        </button>
      </div>

      <Sheet isOpen={activeDropdown === "collection"} title="Collection" onClose={() => setActiveDropdown(null)}
        footer={<button className={Styles.SheetDone} onClick={() => setActiveDropdown(null)}><span>Show activity</span></button>}>
        <Collection isActive={activeDropdown === "collection"} onToggle={() => {}} />
      </Sheet>

      <Sheet isOpen={activeDropdown === "sort"} title="Sort by" onClose={() => setActiveDropdown(null)}>
        <Sort isActive={activeDropdown === "sort"} onToggle={() => setActiveDropdown(null)} />
      </Sheet>
    </div>
  );
};

export default Filters;