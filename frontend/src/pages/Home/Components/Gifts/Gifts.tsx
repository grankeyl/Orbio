import { CSSProperties, FC } from "react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/stores/app.store";
import { getGiftImage } from "@/utils/gift";
import { HeartIcon, TonWhiteIcon } from "@/components/Icons";
import { showToast } from "@/utils/showToast";
import { validateBalance } from "@/utils/app";

import Styles from "./Gifts.module.scss";

import SkeletonGrid from "@/components/SkeletonGrid/SkeletonGrid";
import NotFound from "@/components/NotFound/NotFound";
import SmartImage from "@/components/SmartImage/SmartImage";

interface GiftsProps {
  gifts?: any[];
  isLoaded?: boolean;
}

const Gifts: FC<GiftsProps> = ({ gifts = [], isLoaded = true }) => {
  const navigate = useNavigate();
  const { meData, favoritesGifts, setFavoritesGifts } = useAppStore();
  const cardStyle = (gift: any, i: number) => ({
    animationDelay: `${Math.min(i % 20, 10) * 45}ms`,
  }) as CSSProperties;


  const handleFavorite = (gift: any) => {
    const isFavorite = favoritesGifts.find((item: any) => item.id === gift.id);

    if (isFavorite) {
      setFavoritesGifts(favoritesGifts.filter((item: any) => item.id !== gift.id));
      return;
    }

    showToast("Gift added to favorites!", "success");
    setFavoritesGifts([...favoritesGifts, gift]);
  };

  const handleNavigate = (id: number) => {
    navigate(`/gift/${id}`);
  };

  return (
    <div className={Styles.Gifts}>
      {!isLoaded && <SkeletonGrid />}

      <div className={Styles.GiftsInner}>
        {isLoaded && gifts.length > 0 && (
          gifts.map((gift, i) => (
            <div
              key={i}
              className={Styles.GiftsInnerItem}
              style={cardStyle(gift, i)}
            >
              <div className={Styles.GiftsInnerItemCover}>
                {meData.id !== gift.seller_id && (
                  <div 
                    onClick={() => handleFavorite(gift)}
                    className={cn(
                      Styles.GiftsInnerItemCoverLike,
                      favoritesGifts.find((item: any) => item.id === gift.id) && Styles.Active
                    )} >
                    <HeartIcon />
                  </div>
                )}
                <div className={Styles.GiftsInnerItemCoverImage} onClick={() => handleNavigate(gift.id)}>
                  <SmartImage
                    src={getGiftImage(gift.type, gift.number)}
                    placeholder={getGiftImage(gift.type, gift.number, "small")}
                    alt={gift.type}
                    priority={i < 4}
                  />
                </div>
              </div>
              <div className={Styles.GiftsInnerItemInfo} onClick={() => handleNavigate(gift.id)}>
                <div className={Styles.GiftsInnerItemInfoTitle}>
                  <p>{gift.type}</p>
                </div>
                <div className={Styles.GiftsInnerItemInfoNumber}>
                  <p>#{gift.number}</p>
                </div>
              </div>
              {gift.model_name && (
                <div className={Styles.GiftsInnerItemModel} onClick={() => handleNavigate(gift.id)}>
                  <p>{gift.model_name}</p>
                  {gift.model !== undefined && gift.model !== null && <span>{gift.model}%</span>}
                </div>
              )}
              <div className={Styles.GiftsInnerItemButtons} onClick={() => handleNavigate(gift.id)}>
                <div className={Styles.GiftsInnerItemButtonsButton}>
                  <button>
                    <span>{validateBalance(gift.price)}</span>
                    <TonWhiteIcon />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isLoaded && gifts.length === 0 && <NotFound title="Gifts not found!" />}
    </div>
  );
};

export default Gifts;