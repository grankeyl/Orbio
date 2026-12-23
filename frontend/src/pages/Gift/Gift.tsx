import { FC, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { HeartIcon, ShareIcon, TonWhiteIcon } from "@/components/Icons";
import { useNavigate, useParams } from "react-router-dom";
import { TelegramModule } from "@/hooks/telegram";
import { getGiftImage, getGiftLottie } from "@/utils/gift";
import SmartImage from "@/components/SmartImage/SmartImage";
import { showToast } from "@/utils/showToast";

import * as marketApi from "@/api/services/market.service";

import Lottie from "lottie-react";
import Styles from "./Gift.module.scss";
import Loader from "@/components/Loader/Loader";
import { validateBalance } from "@/utils/app";
import * as userApi from "@/api/services/user.service";
import PurchaseSuccess from "./Components/PurchaseSuccess/PurchaseSuccess";
import BuyConfirm from "./Components/BuyConfirm/BuyConfirm";
import More from "./Components/More/More";


const Gift: FC = () => {
  const navigate = useNavigate();

  const { id } = useParams<{ id: string }>();
  const { meData, favoritesGifts, setFavoritesGifts, setMeData, appGifts, appFloors } = useAppStore();

  const [gift, setGift] = useState<any>(null);
  const [animationData, setAnimationData] = useState<any>(null);
  const [isBuying, setIsBuying] = useState(false);
  const [purchased, setPurchased] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleFavorite = (gift: any) => {
    const isFavorite = favoritesGifts.find((item: any) => item.id === gift.id);
    if (isFavorite) {
      setFavoritesGifts(favoritesGifts.filter((item: any) => item.id !== gift.id));
      return;
    }
    setFavoritesGifts([...favoritesGifts, gift]);
  };

  const fetchGifts = async () => {
    const response = await marketApi.giftGetById(Number(id)) as any;
    if (response.type === "success" && response.data) {
      const data = response.data;

      if (data && data.is_active === false) {
        navigate("/");
      }

      setGift(data);

      const lottieUrl = getGiftLottie(data.type, data.number);
      const json = await fetch(lottieUrl).then((res) => res.json());
      setAnimationData(json);
    }
  };

  const handleShareReferral = (id: number) => {
    TelegramModule.useSendMessage(
      `https://t.me/${import.meta.env.VITE_APP_BOT.replace("@", "")}/store?startapp=gift_${id}`,
      "Look at this gift, it's wonderful!"
    );
  }

  const handleBuy = (gift: any) => {
    if (!meData) return;

    if (meData.id === gift.seller_id) {
      showToast("You can't buy your own gift!", "error");
      return;
    }

    try { TelegramModule.useSoftHaptic(); } catch { /* вне Telegram */ }
    setConfirmOpen(true);
  };

  const collectionFloor = (() => {
    if (!gift || !Array.isArray(appGifts)) return undefined;
    const item = appFloors?.[gift.type] || appGifts.find((g: any) => g.type === gift.type);
    const value = Number(item?.floor);
    return value > 0 ? value : undefined;
  })();

  const doBuy = async (gift: any) => {
    if (!meData || isBuying) return;

    setIsBuying(true);
    try {
      const response = await marketApi.buyGift({ id: gift.id }) as any;
      if (response?.type !== "success") throw new Error("Buy gift failed");

      // Баланс берём с сервера, а не считаем на клиенте
      const me = await userApi.me() as any;
      if (me?.type === "success") setMeData(me.data);
      else setMeData({ ...meData, balance: meData.balance - gift.price });

      TelegramModule.useMediumHaptic();
      setConfirmOpen(false);
      setPurchased(gift);
    } catch (e: any) {
      showToast(e?.message === "Buy gift failed" ? "Couldn't buy this gift, try again" : (e?.message || "Something went wrong!"), "error");
    } finally {
      setIsBuying(false);
    }
  }

  useEffect(() => {
    document.getElementById("root")?.scrollTo(0, 0);
    setPurchased(null);
    setConfirmOpen(false);
    setAnimationData(null);
    fetchGifts();
  }, [id]);

  if (!gift || gift.is_active === false) return <Loader />;

  const isFavorite = !!favoritesGifts.find((item: any) => item.id === gift.id);
  const isOwn = meData.id === gift.seller_id;
  const floor = appFloors?.[gift.type];
  // рыночный floor коллекции (Portals), если на Orbio других лотов нет
  const marketFloor = Number(Array.isArray(appGifts) ? appGifts.find((g: any) => g.type === gift.type)?.floor : 0) || 0;
  const nftLink = `https://t.me/nft/${String(gift.type).replace(/[^A-Za-z0-9]/g, "")}-${gift.number}`;

  const attributes = [
    { label: "Model", value: gift.model_name, rarity: gift.model },
    { label: "Symbol", value: gift.pattern_name, rarity: gift.pattern },
    { label: "Backdrop", value: gift.background_name, rarity: gift.background },
  ];

  // Раскладка карточки подарка по образцу Portals: крупная картинка с названием поверх,
  // таблица атрибутов с редкостью, floor коллекции и две кнопки с ценой второй строкой
  return (
    <div className={Styles.Gift}>
      <main>
        <div className={Styles.Card}>
          <div className={Styles.Hero}>
            <div className={Styles.HeroMedia}>
              {animationData ? (
                <Lottie animationData={animationData} loop autoplay style={{ height: "100%", width: "100%" }} />
              ) : (
                <SmartImage priority src={getGiftImage(gift.type, gift.number, "large")} placeholder={getGiftImage(gift.type, gift.number, "small")} alt={gift.type} />
              )}
            </div>

            <div className={Styles.HeroActions}>
              {!isOwn && (
                <button className={cn(Styles.HeroButton, isFavorite && Styles.Active)} onClick={() => handleFavorite(gift)} aria-label="Favorite">
                  <HeartIcon />
                </button>
              )}
              <button className={Styles.HeroButton} onClick={() => handleShareReferral(gift.id)} aria-label="Share">
                <ShareIcon />
              </button>
            </div>

            <div className={Styles.HeroTitle}>
              <h1>{gift.type}</h1>
              <p>#{gift.number}</p>
            </div>
          </div>

          <div className={Styles.Table}>
            {attributes.map((row) => (
              <div key={row.label} className={Styles.TableRow}>
                <span className={Styles.TableLabel}>{row.label}</span>
                <span className={Styles.TableValue}>
                  <b>{row.value}</b>
                  {row.rarity !== undefined && row.rarity !== null && <em>{row.rarity}%</em>}
                </span>
              </div>
            ))}
            <div className={Styles.TableRow}>
              <span className={Styles.TableLabel}>Floor price</span>
              <span className={Styles.TableValue}>
                {floor ? (
                  <>
                    <b className={Styles.Plain}>{validateBalance(floor.floor)} TON</b>
                    <i>{floor.count} on sale</i>
                  </>
                ) : marketFloor > 0 ? (
                  <>
                    <b className={Styles.Plain}>{validateBalance(marketFloor)} TON</b>
                    <i>market</i>
                  </>
                ) : (
                  <b className={Styles.Plain}>No other listings</b>
                )}
              </span>
            </div>
          </div>

          <More gift={gift} />
        </div>
      </main>

      <div className={Styles.Actions}>
        <button className={Styles.ActionsSecondary} onClick={() => TelegramModule.useLink(nftLink)}>
          <span>View in Telegram</span>
          <small>t.me/nft</small>
        </button>
        <button className={Styles.ActionsPrimary} onClick={() => handleBuy(gift)} disabled={isBuying || isOwn}>
          <span>{isOwn ? "Your gift" : "Buy gift"}</span>
          <small>{validateBalance(gift.price)} TON</small>
        </button>
      </div>

      <BuyConfirm
        isActive={confirmOpen && !purchased}
        gift={gift}
        balance={Number(meData?.balance) || 0}
        floor={collectionFloor}
        isBuying={isBuying}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => doBuy(gift)}
        onTopUp={() => navigate("/profile")}
      />

      <PurchaseSuccess
        isActive={!!purchased}
        gift={purchased}
        balance={meData?.balance}
        onOpenGifts={() => navigate("/gifts")}
        onContinue={() => navigate("/")}
      />
    </div>
  );
};

export default Gift;