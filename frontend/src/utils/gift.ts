// size: small ~5 КБ (иконки в списках), medium ~14 КБ (карточки), large ~38 КБ (крупный показ)
export const getGiftImage = (gift_type: string, gift_number: number, size: "small" | "medium" | "large" = "medium") => {
    if (!gift_type) return "";
    
    // Fragment: имя без пробелов и знаков («Jack in the Box» → jackinthebox, «Durov's Cap» → durovscap)
    const giftType = gift_type.toLowerCase().replace(/[^a-z0-9]/g, "");
    return `https://nft.fragment.com/gift/${giftType}-${gift_number}.${size}.jpg`;
};

export const getGiftLottie = (gift_type: string, gift_number: number) => {
    if (!gift_type) return "";

    // Fragment: имя без пробелов и знаков («Jack in the Box» → jackinthebox, «Durov's Cap» → durovscap)
    const giftType = gift_type.toLowerCase().replace(/[^a-z0-9]/g, "");
    return `https://nft.fragment.com/gift/${giftType}-${gift_number}.lottie.json`;
};

export const getGiftModel = (gift_type: string, gift_model: string) => {
    if (!gift_type) return "";

    const giftType = gift_type.toLowerCase();
    const giftModel = gift_model.replace("’", "'");
    return `https://gifts.coffin.meme/${giftType}/${giftModel}.png`;
};