//@ts-nocheck
// Иконки: набор Phosphor (MIT, https://phosphoricons.com), один стиль и толщина по всему приложению.
// Иконки залиты через fill, поэтому старые стили (path { fill: ... }) продолжают красить их как раньше.
// Логотип TON остаётся своим (это бренд, а не иконка).
import TonWhite from '@/assets/icons/ton-white.svg';
import {
  Storefront,
  Gift,
  ChartLineUp,
  UserCircle,
  CaretDown,
  Hash,
  MagnifyingGlass,
  Heart,
  Check,
  Export,
  X,
  PencilSimple,
  Globe,
  Minus,
  Plus,
  Copy,
} from '@phosphor-icons/react';

const base = { className: 'kit-icon', weight: 'regular' as const };

export const TonWhiteIcon = () => <TonWhite className="kit-icon" />;
export const StoreIcon = () => <Storefront {...base} />;
export const GiftIcon = () => <Gift {...base} />;
export const GraphIcon = () => <ChartLineUp {...base} />;
export const ProfileIcon = () => <UserCircle {...base} />;
export const ChevroneIcon = () => <CaretDown {...base} weight="bold" />;
export const HashtagIcon = () => <Hash {...base} />;
export const SearchIcon = () => <MagnifyingGlass {...base} />;
export const HeartIcon = () => <Heart {...base} />;
export const DoneIcon = () => <Check {...base} weight="bold" />;
export const ShareIcon = () => <Export {...base} />;
export const CloseIcon = () => <X {...base} weight="bold" />;
export const PenIcon = () => <PencilSimple {...base} />;
export const NetworkIcon = () => <Globe {...base} />;
export const RemoveIcon = () => <Minus {...base} weight="bold" />;
export const AddIcon = () => <Plus {...base} weight="bold" />;
export const CopyIcon = () => <Copy {...base} />;
