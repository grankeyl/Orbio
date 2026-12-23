import { FC, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { copyToClipboard } from "@/utils/copyToClipboard";
import { AddIcon, ChevroneIcon, CopyIcon, RemoveIcon, ShareIcon, TonWhiteIcon } from "@/components/Icons";
import { showToast } from "@/utils/showToast";
import { useTonAddress, useTonConnectUI } from "@tonconnect/ui-react";
import { shortenString, validateBalance } from "@/utils/app";
import { TelegramModule } from "@/hooks/telegram";

import Styles from "./Profile.module.scss";

import DisconnectModal from "./Components/Disconnect/Disconnect";
import FriendsComponent from "./Components/Friends/Friends";
import WithdrawModal from "./Components/Withdraw/Withdraw";
import WithdrawErrorModal from "./Components/Withdraw/Error/Error";
import DepositModal from "./Components/Deposit/Deposit";

import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftModel } from "@/utils/gift";
import ModalPortal from "@/components/ModalPortal";
const Profile: FC = () => {
  const userFriendlyAddress = useTonAddress();

  const { meData } = useAppStore();

  const [tonConnectUI] = useTonConnectUI();
  const [activeDropdown, setActiveDropdown] = useState<"disconnect" | "witdraw" | "withdraw-error" | "deposit" | null>(null);
  const [modalWithdrawErrorText, setModalWithdrawErrorText] = useState<string>("");
  const [isCopyLink, setIsCopyLink] = useState(false);

  const handleOpenDisconnect = () => {
    if (activeDropdown === "disconnect") {
      setActiveDropdown(null);
      return;
    };
    setActiveDropdown("disconnect");
  };

  const handleOpenWithdraw = () => setActiveDropdown("witdraw");
  const handleOpenWithdrawError = () => setActiveDropdown("withdraw-error");
  const handleOpenDeposit = () => setActiveDropdown("deposit");

  useEffect(() => {
    window.addEventListener("openDisconnectModal", handleOpenDisconnect);
    window.addEventListener("openWithdrawModal", handleOpenWithdraw);
    window.addEventListener("openWithdrawErrorModal", handleOpenWithdrawError);
    window.addEventListener("openDepositModal", handleOpenDeposit);

    return () => {
      window.removeEventListener("openDisconnectModal", handleOpenDisconnect);
      window.removeEventListener("openWithdrawModal", handleOpenWithdraw);
      window.removeEventListener("openWithdrawErrorModal", handleOpenWithdrawError);
      window.removeEventListener("openDepositModal", handleOpenDeposit);
    };
  }, []);

  const handleCloseModals = () => {
    setActiveDropdown(null);
  };

  const handleConnectWallet = () => {
    tonConnectUI.openModal();
  }

  const handleWithdraw = () => {
    if (!userFriendlyAddress) {
      showToast("Please connect wallet first!", "error");
      return;
    }

    handleOpenWithdraw();
  }

  const handleDeposit = () => {
    if (!userFriendlyAddress) {
      showToast("Please connect wallet first!", "error");
      return;
    }

    handleOpenDeposit();
  }

  const handleCopyLink = (link: string) => {
    const copy = copyToClipboard(link);
    if (!copy) return;

    setIsCopyLink(true);
    showToast("Link copied to clipboard!", "success");
    setTimeout(() => setIsCopyLink(false), 1900);
  }

  const handleShareReferral = (url: string) => {
    TelegramModule.useSendMessage(
      url,
      "This is the place to get and sell gifts! Check it out!"
    );
  }

  return (
    <div className={Styles.Profile}>
      <main>
        <div className={Styles.ProfileInner}>
          
          {/* Карточка пользователя */}
          <div className={Styles.Hero}>
            <div className={Styles.HeroAvatar}>
              <SmartImage fallback="/default-avatar.svg" priority src={meData.photo_url} alt="" />
            </div>
            <h4 className={Styles.HeroName}>{meData.first_name}</h4>
            {meData.username && <p className={Styles.HeroUsername}>@{meData.username}</p>}

            {!userFriendlyAddress ? (
              <button className={Styles.HeroWallet} onClick={handleConnectWallet}>
                <TonWhiteIcon />
                <span>Connect wallet</span>
              </button>
            ) : (
              <div className={Styles.HeroWalletWrap}>
                <button className={cn(Styles.HeroWallet, Styles.Connected)} onClick={handleOpenDisconnect}>
                  <TonWhiteIcon />
                  <span>{shortenString(userFriendlyAddress)}</span>
                  <ChevroneIcon />
                </button>
                {activeDropdown === "disconnect" && (
                  <DisconnectModal isActive={activeDropdown === "disconnect"} onToggle={handleCloseModals} />
                )}
              </div>
            )}
          </div>

          {/* Баланс */}
          <div className={Styles.Balance}>
            <p className={Styles.BalanceLabel}>Balance</p>
            <div className={Styles.BalanceAmount}>
              <p>{validateBalance(meData.balance)}</p>
              <TonWhiteIcon />
            </div>
            <div className={Styles.BalanceButtons}>
              <button onClick={handleWithdraw}>
                <RemoveIcon />
                <span>Withdraw</span>
              </button>
              <button className={Styles.BalanceButtonsPrimary} onClick={handleDeposit}>
                <AddIcon />
                <span>Deposit</span>
              </button>
            </div>
          </div>

          {/* Рефералка */}
          <div className={Styles.Invite}>
            <div className={Styles.InviteHead}>
              <div>
                <h4>Invite friends</h4>
                <p>Share your link and earn TON from their trades</p>
              </div>
              <SmartImage className={Styles.InviteArt} src={getGiftModel("Heart Locket", "Golden")} alt="" fallback="" />
            </div>

            <button
              className={cn(Styles.InviteLink, isCopyLink && Styles.Copied)}
              onClick={() => handleCopyLink(meData.referral_link)}
            >
              <span>{meData.referral_link}</span>
              {isCopyLink ? <em>Copied</em> : <CopyIcon />}
            </button>

            <button className={Styles.InviteShare} onClick={() => handleShareReferral(meData.referral_link)}>
              <span>Share link</span>
              <ShareIcon />
            </button>
          </div>

          <FriendsComponent />

        </div>

        <WithdrawModal
          isActive={activeDropdown === "witdraw"}
          onToggle={handleCloseModals}
          setModalWithdrawErrorText={setModalWithdrawErrorText}
        />

        <WithdrawErrorModal
          isActive={activeDropdown === "withdraw-error"}
          onToggle={handleCloseModals}
          text={modalWithdrawErrorText}
        />

        <DepositModal
          isActive={activeDropdown === "deposit"}
          onToggle={handleCloseModals}
        />

        <ModalPortal><div className={cn(Styles.Overlay, activeDropdown && activeDropdown !== "disconnect" && Styles.Active)} onClick={handleCloseModals} /></ModalPortal>
      </main>
    </div>
  )
}

export default Profile;