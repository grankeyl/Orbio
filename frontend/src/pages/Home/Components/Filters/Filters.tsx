import { FC, useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { ChevroneIcon, SearchIcon, TonWhiteIcon } from "@/components/Icons";
import { getNameSortFilter } from "@/utils/filter";

import Styles from "./Filters.module.scss";
import Collection from "./Collection/Collection";
import Model from "./Model/Model";
import Sort from "./Sort/Sort";
import Sheet from "@/components/Sheet/Sheet";

const Filters: FC = () => {
  const { filtersHomeData, setFiltersHomeData } = useAppStore();
  
  const [activeDropdown, setActiveDropdown] = useState<"collection" | "model" | "sort" | "price" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [collectionsValue, setCollectionsValue] = useState<any>();
  const [modelsValue, setModelsValue] = useState<any>();
  const [sortValue, setSortValue] = useState<any>("latest");
  const [fromPriceValue, setFromPriceValue] = useState<number>(0);
  const [toPriceValue, setToPriceValue] = useState<number>(0);
  const [numberValue, setNumberValue] = useState<number>(0);

  const toggleDropdown = (key: "collection" | "model" | "sort" | "price") => {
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

    // шторки закрываются своим затемнением, клик вне панели фильтров их не трогает
    void handleClickOutside;
    return () => {};
  }, []);

  useEffect(() => {
    setCollectionsValue(filtersHomeData.collection);
    setModelsValue(filtersHomeData.model);
    setSortValue(filtersHomeData.sort_by);
  }, [filtersHomeData]);

  useEffect(() => {
    setTimeout(() => {
      if (fromPriceValue === 0 && toPriceValue === 0 && numberValue === 0) {
        setFiltersHomeData({ 
          collection: filtersHomeData.collection,
          model: filtersHomeData.model,
          sort_by: sortValue,
          from_price: null,
          to_price: null,
          number: null,
        });
        return;
      }

      setFiltersHomeData({ 
        collection: filtersHomeData.collection,
        model: filtersHomeData.model,
        sort_by: sortValue,
        from_price: fromPriceValue,
        to_price: toPriceValue,
        number: numberValue,
      });
    }, 340);
  }, [fromPriceValue, toPriceValue, numberValue]);

  const priceActive = fromPriceValue > 0 || toPriceValue > 0;
  const priceLabel = priceActive
    ? `${fromPriceValue || 0}–${toPriceValue || "∞"}`
    : "Price";

  const close = () => setActiveDropdown(null);

  // Компактная панель: поиск + сортировка, ниже чипы. Списки открываются шторкой поверх экрана (как в MemGift).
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
            <path d="M6 3.5v13M6 16.5l-3-3M6 16.5l3-3M14 16.5v-13M14 3.5l-3 3M14 3.5l3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className={Styles.Chips}>
        <button
          className={cn(Styles.Chip, collectionsValue?.length > 0 && Styles.Selected)}
          onClick={() => toggleDropdown("collection")}
        >
          <p>{(collectionsValue?.length && collectionsValue.join(", ")) || "Collection"}</p>
          <ChevroneIcon />
        </button>

        <button
          className={cn(
            Styles.Chip,
            modelsValue?.length > 0 && Styles.Selected,
            (!filtersHomeData.collection || !filtersHomeData.collection.length) && Styles.Inactive
          )}
          onClick={() => toggleDropdown("model")}
        >
          <p>{(modelsValue?.length && modelsValue.join(", ")) || "Model"}</p>
          <ChevroneIcon />
        </button>

        <button className={cn(Styles.Chip, priceActive && Styles.Selected)} onClick={() => toggleDropdown("price")}>
          <p>{priceLabel}</p>
          <ChevroneIcon />
        </button>
      </div>

      <Sheet isOpen={activeDropdown === "collection"} title="Collection" onClose={close}
        footer={<button className={Styles.SheetDone} onClick={close}><span>Show gifts</span></button>}>
        <Collection isActive={activeDropdown === "collection"} onToggle={() => {}} />
      </Sheet>

      <Sheet isOpen={activeDropdown === "model"} title="Model" onClose={close}
        footer={<button className={Styles.SheetDone} onClick={close}><span>Show gifts</span></button>}>
        <Model isActive={activeDropdown === "model"} onToggle={() => {}} />
      </Sheet>

      <Sheet isOpen={activeDropdown === "sort"} title="Sort by" onClose={close}>
        <Sort isActive={activeDropdown === "sort"} onToggle={close} />
      </Sheet>

      <Sheet isOpen={activeDropdown === "price"} title="Price" onClose={close}
        footer={
          <div className={Styles.SheetButtons}>
            <button onClick={() => { setFromPriceValue(0); setToPriceValue(0); }}><span>Reset</span></button>
            <button className={Styles.SheetDone} onClick={close}><span>Show gifts</span></button>
          </div>
        }>
        <div className={Styles.PriceRow}>
          <label className={Styles.PriceInput}>
            <span>From</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              onChange={(e) => setFromPriceValue(Number(e.target.value.replace(",", ".")) || 0)}
              value={fromPriceValue === 0 ? "" : fromPriceValue}
            />
            <TonWhiteIcon />
          </label>
          <label className={Styles.PriceInput}>
            <span>To</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="Any"
              onChange={(e) => setToPriceValue(Number(e.target.value.replace(",", ".")) || 0)}
              value={toPriceValue === 0 ? "" : toPriceValue}
            />
            <TonWhiteIcon />
          </label>
        </div>
      </Sheet>
    </div>
  );
};

export default Filters;