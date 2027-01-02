/**
 * Every small interface icon in the game, in one place.
 *
 * The shapes come from Phosphor (solid weight for objects, bold weight for arrows and
 * other line symbols), so they stay readable on a TV from across the room. To change
 * an icon everywhere, change it here.
 */
import type { ComponentType } from 'react';
import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  ArrowsClockwiseIcon,
  BeerBottleIcon,
  BookOpenIcon,
  CalendarPlusIcon,
  CalendarCheckIcon,
  CameraIcon,
  HouseIcon,
  UserIcon,
  CaretDoubleRightIcon,
  CaretDownIcon,
  ChatCircleIcon,
  CheckIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  ClockCounterClockwiseIcon,
  CloudIcon,
  ConfettiIcon,
  CopyIcon,
  CornersInIcon,
  CornersOutIcon,
  CrownIcon,
  DatabaseIcon,
  DeviceMobileIcon,
  DiceFiveIcon,
  DownloadSimpleIcon,
  ExportIcon,
  EyeIcon,
  EyeSlashIcon,
  FileTextIcon,
  FireIcon,
  FlagIcon,
  FloppyDiskIcon,
  GlobeIcon,
  GlobeHemisphereEastIcon,
  GridNineIcon,
  HardDriveIcon,
  HeartIcon,
  LockIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MedalIcon,
  MegaphoneIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  MusicNotesIcon,
  PaperPlaneRightIcon,
  PauseIcon,
  PencilIcon,
  PencilSimpleIcon,
  PlayIcon,
  PlusIcon,
  PlusCircleIcon,
  ProhibitIcon,
  PushPinIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
  ShieldWarningIcon,
  ShuffleIcon,
  SignInIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StackIcon,
  StarIcon,
  SwordIcon,
  TelevisionIcon,
  TicketIcon,
  TranslateIcon,
  TrashIcon,
  TrophyIcon,
  UserCheckIcon,
  UserCircleIcon,
  UserPlusIcon,
  UsersThreeIcon,
  WarningIcon,
  WifiSlashIcon,
  XIcon,
  XCircleIcon,
  type IconProps,
  MoonIcon,
  SunIcon,
  CaretRightIcon,
  TimerIcon,
} from '@phosphor-icons/react';

function withWeight(Icon: ComponentType<IconProps>, weight: 'fill' | 'bold') {
  return function GameIcon(props: IconProps) {
    return <Icon weight={weight} aria-hidden={props['aria-label'] ? undefined : true} {...props} />;
  };
}

export const AlertTriangle = withWeight(WarningIcon, 'fill');
export const Archive = withWeight(ArchiveIcon, 'fill');
export const ArrowDown = withWeight(ArrowDownIcon, 'bold');
export const ArrowLeft = withWeight(ArrowLeftIcon, 'bold');
export const ArrowRight = withWeight(ArrowRightIcon, 'bold');
export const ArrowUp = withWeight(ArrowUpIcon, 'bold');
export const Award = withWeight(MedalIcon, 'fill');
export const Ban = withWeight(ProhibitIcon, 'fill');
export const Beer = withWeight(BeerBottleIcon, 'fill');
export const BookOpen = withWeight(BookOpenIcon, 'fill');
export const Camera = withWeight(CameraIcon, 'fill');
export const CalendarCheck = withWeight(CalendarCheckIcon, 'fill');
export const House = withWeight(HouseIcon, 'fill');
export const Person = withWeight(UserIcon, 'fill');
export const ChevronRight = withWeight(CaretRightIcon, 'bold');
export const Moon = withWeight(MoonIcon, 'fill');
export const Sun = withWeight(SunIcon, 'fill');
export const Check = withWeight(CheckIcon, 'bold');
export const CheckCircle2 = withWeight(CheckCircleIcon, 'fill');
export const ChevronDown = withWeight(CaretDownIcon, 'bold');
export const Cloud = withWeight(CloudIcon, 'fill');
export const Copy = withWeight(CopyIcon, 'fill');
export const Crown = withWeight(CrownIcon, 'fill');
export const Database = withWeight(DatabaseIcon, 'fill');
export const Dices = withWeight(DiceFiveIcon, 'fill');
export const Download = withWeight(DownloadSimpleIcon, 'bold');
export const Edit3 = withWeight(PencilSimpleIcon, 'fill');
export const ExternalLink = withWeight(ArrowSquareOutIcon, 'bold');
export const Eye = withWeight(EyeIcon, 'fill');
export const EyeOff = withWeight(EyeSlashIcon, 'fill');
export const FileText = withWeight(FileTextIcon, 'fill');
export const Flag = withWeight(FlagIcon, 'fill');
export const Flame = withWeight(FireIcon, 'fill');
export const Globe = withWeight(GlobeIcon, 'fill');
export const Globe2 = withWeight(GlobeHemisphereEastIcon, 'fill');
export const HardDrive = withWeight(HardDriveIcon, 'fill');
export const Heart = withWeight(HeartIcon, 'fill');
export const CalendarPlus = withWeight(CalendarPlusIcon, 'fill');
export const History = withWeight(ClockCounterClockwiseIcon, 'bold');
export const Languages = withWeight(TranslateIcon, 'bold');
export const Layers = withWeight(StackIcon, 'fill');
export const LayoutGrid = withWeight(GridNineIcon, 'bold');
export const Loader2 = withWeight(CircleNotchIcon, 'bold');
export const Lock = withWeight(LockIcon, 'fill');
export const LogIn = withWeight(SignInIcon, 'bold');
export const LogOut = withWeight(SignOutIcon, 'bold');
export const MapPin = withWeight(MapPinIcon, 'fill');
export const Maximize2 = withWeight(CornersOutIcon, 'bold');
export const Megaphone = withWeight(MegaphoneIcon, 'fill');
export const MessageCircle = withWeight(ChatCircleIcon, 'fill');
export const Mic = withWeight(MicrophoneIcon, 'fill');
export const MicOff = withWeight(MicrophoneSlashIcon, 'fill');
export const Minimize2 = withWeight(CornersInIcon, 'bold');
export const Music = withWeight(MusicNotesIcon, 'fill');
export const PartyPopper = withWeight(ConfettiIcon, 'fill');
export const Pause = withWeight(PauseIcon, 'fill');
export const Pencil = withWeight(PencilIcon, 'fill');
export const Pin = withWeight(PushPinIcon, 'fill');
export const Play = withWeight(PlayIcon, 'fill');
export const Plus = withWeight(PlusIcon, 'bold');
export const PlusCircle = withWeight(PlusCircleIcon, 'fill');
export const RefreshCw = withWeight(ArrowsClockwiseIcon, 'bold');
export const RotateCcw = withWeight(ArrowCounterClockwiseIcon, 'bold');
export const Save = withWeight(FloppyDiskIcon, 'fill');
export const Search = withWeight(MagnifyingGlassIcon, 'bold');
export const Send = withWeight(PaperPlaneRightIcon, 'fill');
export const Share = withWeight(ExportIcon, 'fill');
export const Share2 = withWeight(ShareNetworkIcon, 'fill');
export const ShieldAlert = withWeight(ShieldWarningIcon, 'fill');
export const ShieldCheck = withWeight(ShieldCheckIcon, 'fill');
export const Shuffle = withWeight(ShuffleIcon, 'bold');
export const SkipForward = withWeight(CaretDoubleRightIcon, 'fill');
export const SlidersHorizontal = withWeight(SlidersHorizontalIcon, 'fill');
export const Smartphone = withWeight(DeviceMobileIcon, 'fill');
export const Sparkles = withWeight(StarIcon, 'fill');
export const Swords = withWeight(SwordIcon, 'fill');
export const Ticket = withWeight(TicketIcon, 'fill');
export const Trash2 = withWeight(TrashIcon, 'fill');
export const Trophy = withWeight(TrophyIcon, 'fill');
export const Tv = withWeight(TelevisionIcon, 'fill');
export const UserCheck = withWeight(UserCheckIcon, 'fill');
export const UserCircle2 = withWeight(UserCircleIcon, 'fill');
export const UserPlus = withWeight(UserPlusIcon, 'fill');
export const Users = withWeight(UsersThreeIcon, 'fill');
export const Volume2 = withWeight(SpeakerHighIcon, 'fill');
export const VolumeX = withWeight(SpeakerSlashIcon, 'fill');
export const WifiOff = withWeight(WifiSlashIcon, 'bold');
export const Timer = withWeight(TimerIcon, 'fill');
export const X = withWeight(XIcon, 'bold');
export const XCircle = withWeight(XCircleIcon, 'fill');
