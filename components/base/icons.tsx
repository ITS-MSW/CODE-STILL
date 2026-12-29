import type * as React from "react";
import {
  Archive as ArchiveDuotone,
  ArrowLeft as ArrowLeftDuotone,
  ArrowRight as ArrowRightDuotone,
  ArrowUpRight as ArrowUpRightDuotone,
  At as AtDuotone,
  Bell as BellDuotone,
  Bin2 as Bin2Duotone,
  Bold as BoldDuotone,
  Building as BuildingDuotone,
  Calendar as CalendarDuotone,
  ChartColumn as ChartColumnDuotone,
  Check as CheckDuotone,
  ChevronDown as ChevronDownDuotone,
  ChevronLeft as ChevronLeftDuotone,
  ChevronRight as ChevronRightDuotone,
  ChevronUp as ChevronUpDuotone,
  ChevronsUpDown as ChevronsUpDownDuotone,
  CircleAlert as CircleAlertDuotone,
  CircleCheck as CircleCheckDuotone,
  Columns3 as Columns3Duotone,
  Copy as CopyDuotone,
  File as FileDuotone,
  FileText as FileTextDuotone,
  GridSquares as GridSquaresDuotone,
  Hash as HashDuotone,
  Inbox as InboxDuotone,
  Info as InfoDuotone,
  Italic as ItalicDuotone,
  Layers as LayersDuotone,
  LayoutDashboard as LayoutDashboardDuotone,
  Link as LinkDuotone,
  List as ListDuotone,
  LoaderCircle as LoaderCircleDuotone,
  Mail as MailDuotone,
  MessageSquare as MessageSquareDuotone,
  Minus as MinusDuotone,
  Monitor as MonitorDuotone,
  Moon as MoonDuotone,
  MoreHorizontal as MoreHorizontalDuotone,
  MoreVertical as MoreVerticalDuotone,
  Palette as PaletteDuotone,
  PanelRight as PanelRightDuotone,
  Pen as PenDuotone,
  Play as PlayDuotone,
  Plus as PlusDuotone,
  Receipt as ReceiptDuotone,
  RotateCw as RotateCwDuotone,
  Search as SearchDuotone,
  Settings as SettingsDuotone,
  Smartphone as SmartphoneDuotone,
  Sparkles as SparklesDuotone,
  SquareArrowOutUpRight as SquareArrowOutUpRightDuotone,
  Star as StarDuotone,
  Sun as SunDuotone,
  Tablet as TabletDuotone,
  TriangleAlert as TriangleAlertDuotone,
  Underline as UnderlineDuotone,
  User as UserDuotone,
  Users as UsersDuotone,
  Workflow as WorkflowDuotone,
  X as XDuotone,
  CloudUpload as CloudUploadDuotone,
  DoubleCheck as DoubleCheckDuotone,
  Image as ImageDuotone,
  Pause as PauseDuotone,
  RotateCcw as RotateCcwDuotone,
  Undo as UndoDuotone,
  Download as DownloadDuotone,
  CircleX as CircleXDuotone,
  Minimize2 as Minimize2Duotone,
  Flame as FlameDuotone,
  Trophy as TrophyDuotone,
  Send as SendDuotone,
  OctagonAlert as OctagonAlertDuotone,
  ArrowUp as ArrowUpDuotone,
  ArrowDown as ArrowDownDuotone,
  ClipboardPaste as ClipboardPasteDuotone,
  Eye as EyeDuotone,
  EyeOff as EyeOffDuotone,
  FastForward as FastForwardDuotone,
  Reply as ReplyDuotone,
  ReplyAll as ReplyAllDuotone,
  Forward as ForwardDuotone,
  FileCode as FileCodeDuotone,
  FileCog as FileCogDuotone,
  FileImage as FileImageDuotone,
  FileLock as FileLockDuotone,
  FileTerminal as FileTerminalDuotone,
  FileType as FileTypeDuotone,
  FlaskConical as FlaskConicalDuotone,
  Folder as FolderDuotone,
  FolderOpen as FolderOpenDuotone,
  GitBranch as GitBranchDuotone,
  GitCompareArrows as GitCompareArrowsDuotone,
  GitMerge as GitMergeDuotone,
  Globe as GlobeDuotone,
  Hammer as HammerDuotone,
  Lock as LockDuotone,
  Package as PackageDuotone,
  Rocket as RocketDuotone,
  Tag as TagDuotone,
  Webhook as WebhookDuotone,
  TextWrap as TextWrapDuotone,
  BookOpen as BookOpenDuotone,
  CirclePause as CirclePauseDuotone,
  Clock as ClockDuotone,
  CloudOff as CloudOffDuotone,
  CornerDownLeft as CornerDownLeftDuotone,
  CreditCard as CreditCardDuotone,
  FileSpreadsheet as FileSpreadsheetDuotone,
  Flag as FlagDuotone,
  Gauge as GaugeDuotone,
  House as HouseDuotone,
  KeyRound as KeyRoundDuotone,
  ListFilter as ListFilterDuotone,
  LogIn as LogInDuotone,
  MailCheck as MailCheckDuotone,
  MailOpen as MailOpenDuotone,
  PartyPopper as PartyPopperDuotone,
  PencilRuler as PencilRulerDuotone,
  Rss as RssDuotone,
  SearchX as SearchXDuotone,
  ShieldCheck as ShieldCheckDuotone,
  TrendingUp as TrendingUpDuotone,
  Wrench as WrenchDuotone,
  FingerprintPattern as FingerprintPatternDuotone,
  MountainSnow as MountainSnowDuotone,
  WifiExclamation as WifiExclamationDuotone,
  ArrowDownRight as ArrowDownRightDuotone,
  BadgeCheck as BadgeCheckDuotone,
  Ban as BanDuotone,
  BarChart2 as BarChart2Duotone,
  BellRing as BellRingDuotone,
  Bookmark as BookmarkDuotone,
  Bot as BotDuotone,
  Braces as BracesDuotone,
  CalendarDays as CalendarDaysDuotone,
  ChartSpline as ChartSplineDuotone,
  CircleDashed as CircleDashedDuotone,
  CircleDot as CircleDotDuotone,
  Clipboard as ClipboardDuotone,
  CodeXml as CodeXmlDuotone,
  Database as DatabaseDuotone,
  Feather as FeatherDuotone,
  Filter as FilterDuotone,
  HardDrive as HardDriveDuotone,
  Heart as HeartDuotone,
  Laptop as LaptopDuotone,
  ListChecks as ListChecksDuotone,
  LogOut as LogOutDuotone,
  MapPin as MapPinDuotone,
  Megaphone as MegaphoneDuotone,
  Menu as MenuDuotone,
  NotebookPen as NotebookPenDuotone,
  PanelsTopLeft as PanelsTopLeftDuotone,
  Paperclip as PaperclipDuotone,
  Pin as PinDuotone,
  Repeat2 as Repeat2Duotone,
  Share as ShareDuotone,
  Shield as ShieldDuotone,
  ShieldAlert as ShieldAlertDuotone,
  ShoppingBag as ShoppingBagDuotone,
  Square as SquareDuotone,
  SquarePen as SquarePenDuotone,
  SquareTerminal as SquareTerminalDuotone,
  Telescope as TelescopeDuotone,
  ThumbsUp as ThumbsUpDuotone,
  Truck as TruckDuotone,
  UserCog as UserCogDuotone,
  UserMinus as UserMinusDuotone,
  UserPlus as UserPlusDuotone,
  Wallet as WalletDuotone,
  HandOpen as HandOpenDuotone,
  HeartHandshake as HeartHandshakeDuotone,
  LayoutColumns as LayoutColumnsDuotone,
  LibraryBig as LibraryBigDuotone,
  Message as MessageDuotone,
  Scroll as ScrollDuotone,
  TextQuote as TextQuoteDuotone,
  UserCheck as UserCheckDuotone,
  UserX as UserXDuotone,
  AlarmClock as AlarmClockDuotone,
  CalendarClock as CalendarClockDuotone,
  Eraser as EraserDuotone,
  GitCommitHorizontal as GitCommitHorizontalDuotone,
  PenLine as PenLineDuotone,
  Timer as TimerDuotone,
  ZapOff as ZapOffDuotone,
  GripVertical as GripVerticalDuotone,
  FaceSmilePlus as FaceSmilePlusDuotone,
  Maximize as MaximizeDuotone,
  Minimize as MinimizeDuotone,
  Heading1 as Heading1Duotone,
  Heading2 as Heading2Duotone,
  Heading3 as Heading3Duotone,
  Highlighter as HighlighterDuotone,
  History as HistoryDuotone,
  ListOrdered as ListOrderedDuotone,
  MessageSquareDot as MessageSquareDotDuotone,
  Redo as RedoDuotone,
  Strikethrough as StrikethroughDuotone,
} from "@keyline-icons/react/duotone";
import {
  Archive as ArchiveFill,
  ArrowLeft as ArrowLeftFill,
  ArrowRight as ArrowRightFill,
  ArrowUpRight as ArrowUpRightFill,
  At as AtFill,
  Bell as BellFill,
  Bin2 as Bin2Fill,
  Bold as BoldFill,
  Building as BuildingFill,
  Calendar as CalendarFill,
  ChartColumn as ChartColumnFill,
  Check as CheckFill,
  ChevronDown as ChevronDownFill,
  ChevronLeft as ChevronLeftFill,
  ChevronRight as ChevronRightFill,
  ChevronUp as ChevronUpFill,
  ChevronsUpDown as ChevronsUpDownFill,
  CircleAlert as CircleAlertFill,
  CircleCheck as CircleCheckFill,
  Columns3 as Columns3Fill,
  Copy as CopyFill,
  File as FileFill,
  FileText as FileTextFill,
  GridSquares as GridSquaresFill,
  Hash as HashFill,
  Inbox as InboxFill,
  Info as InfoFill,
  Italic as ItalicFill,
  Layers as LayersFill,
  LayoutDashboard as LayoutDashboardFill,
  Link as LinkFill,
  List as ListFill,
  LoaderCircle as LoaderCircleFill,
  Mail as MailFill,
  MessageSquare as MessageSquareFill,
  Minus as MinusFill,
  Monitor as MonitorFill,
  Moon as MoonFill,
  MoreHorizontal as MoreHorizontalFill,
  MoreVertical as MoreVerticalFill,
  Palette as PaletteFill,
  PanelRight as PanelRightFill,
  Pen as PenFill,
  Play as PlayFill,
  Plus as PlusFill,
  Receipt as ReceiptFill,
  RotateCw as RotateCwFill,
  Search as SearchFill,
  Settings as SettingsFill,
  Smartphone as SmartphoneFill,
  Sparkles as SparklesFill,
  SquareArrowOutUpRight as SquareArrowOutUpRightFill,
  Star as StarFill,
  Sun as SunFill,
  Tablet as TabletFill,
  TriangleAlert as TriangleAlertFill,
  Underline as UnderlineFill,
  User as UserFill,
  Users as UsersFill,
  Workflow as WorkflowFill,
  X as XFill,
  CloudUpload as CloudUploadFill,
  DoubleCheck as DoubleCheckFill,
  Image as ImageFill,
  Pause as PauseFill,
  RotateCcw as RotateCcwFill,
  Undo as UndoFill,
  Download as DownloadFill,
  CircleX as CircleXFill,
  Minimize2 as Minimize2Fill,
  Flame as FlameFill,
  Trophy as TrophyFill,
  Send as SendFill,
  OctagonAlert as OctagonAlertFill,
  ArrowUp as ArrowUpFill,
  ArrowDown as ArrowDownFill,
  ClipboardPaste as ClipboardPasteFill,
  Eye as EyeFill,
  EyeOff as EyeOffFill,
  FastForward as FastForwardFill,
  Reply as ReplyFill,
  ReplyAll as ReplyAllFill,
  Forward as ForwardFill,
  FileCode as FileCodeFill,
  FileCog as FileCogFill,
  FileImage as FileImageFill,
  FileLock as FileLockFill,
  FileTerminal as FileTerminalFill,
  FileType as FileTypeFill,
  FlaskConical as FlaskConicalFill,
  Folder as FolderFill,
  FolderOpen as FolderOpenFill,
  GitBranch as GitBranchFill,
  GitCompareArrows as GitCompareArrowsFill,
  GitMerge as GitMergeFill,
  Globe as GlobeFill,
  Hammer as HammerFill,
  Lock as LockFill,
  Package as PackageFill,
  Rocket as RocketFill,
  Tag as TagFill,
  Webhook as WebhookFill,
  TextWrap as TextWrapFill,
  BookOpen as BookOpenFill,
  CirclePause as CirclePauseFill,
  Clock as ClockFill,
  CloudOff as CloudOffFill,
  CornerDownLeft as CornerDownLeftFill,
  CreditCard as CreditCardFill,
  FileSpreadsheet as FileSpreadsheetFill,
  Flag as FlagFill,
  Gauge as GaugeFill,
  House as HouseFill,
  KeyRound as KeyRoundFill,
  ListFilter as ListFilterFill,
  LogIn as LogInFill,
  MailCheck as MailCheckFill,
  MailOpen as MailOpenFill,
  PartyPopper as PartyPopperFill,
  PencilRuler as PencilRulerFill,
  Rss as RssFill,
  SearchX as SearchXFill,
  ShieldCheck as ShieldCheckFill,
  TrendingUp as TrendingUpFill,
  Wrench as WrenchFill,
  FingerprintPattern as FingerprintPatternFill,
  MountainSnow as MountainSnowFill,
  WifiExclamation as WifiExclamationFill,
  ArrowDownRight as ArrowDownRightFill,
  BadgeCheck as BadgeCheckFill,
  Ban as BanFill,
  BarChart2 as BarChart2Fill,
  BellRing as BellRingFill,
  Bookmark as BookmarkFill,
  Bot as BotFill,
  Braces as BracesFill,
  CalendarDays as CalendarDaysFill,
  ChartSpline as ChartSplineFill,
  CircleDashed as CircleDashedFill,
  CircleDot as CircleDotFill,
  Clipboard as ClipboardFill,
  CodeXml as CodeXmlFill,
  Database as DatabaseFill,
  Feather as FeatherFill,
  Filter as FilterFill,
  HardDrive as HardDriveFill,
  Heart as HeartFill,
  Laptop as LaptopFill,
  ListChecks as ListChecksFill,
  LogOut as LogOutFill,
  MapPin as MapPinFill,
  Megaphone as MegaphoneFill,
  Menu as MenuFill,
  NotebookPen as NotebookPenFill,
  PanelsTopLeft as PanelsTopLeftFill,
  Paperclip as PaperclipFill,
  Pin as PinFill,
  Repeat2 as Repeat2Fill,
  Share as ShareFill,
  Shield as ShieldFill,
  ShieldAlert as ShieldAlertFill,
  ShoppingBag as ShoppingBagFill,
  Square as SquareFill,
  SquarePen as SquarePenFill,
  SquareTerminal as SquareTerminalFill,
  Telescope as TelescopeFill,
  ThumbsUp as ThumbsUpFill,
  Truck as TruckFill,
  UserCog as UserCogFill,
  UserMinus as UserMinusFill,
  UserPlus as UserPlusFill,
  Wallet as WalletFill,
  HandOpen as HandOpenFill,
  HeartHandshake as HeartHandshakeFill,
  LayoutColumns as LayoutColumnsFill,
  LibraryBig as LibraryBigFill,
  Message as MessageFill,
  Scroll as ScrollFill,
  TextQuote as TextQuoteFill,
  UserCheck as UserCheckFill,
  UserX as UserXFill,
  AlarmClock as AlarmClockFill,
  CalendarClock as CalendarClockFill,
  Eraser as EraserFill,
  GitCommitHorizontal as GitCommitHorizontalFill,
  PenLine as PenLineFill,
  Timer as TimerFill,
  ZapOff as ZapOffFill,
  GripVertical as GripVerticalFill,
  FaceSmilePlus as FaceSmilePlusFill,
  Maximize as MaximizeFill,
  Minimize as MinimizeFill,
  Heading1 as Heading1Fill,
  Heading2 as Heading2Fill,
  Heading3 as Heading3Fill,
  Highlighter as HighlighterFill,
  History as HistoryFill,
  ListOrdered as ListOrderedFill,
  MessageSquareDot as MessageSquareDotFill,
  Redo as RedoFill,
  Strikethrough as StrikethroughFill,
} from "@keyline-icons/react/fill";
import {
  Archive as ArchiveStroke,
  ArrowLeft as ArrowLeftStroke,
  ArrowRight as ArrowRightStroke,
  ArrowUpRight as ArrowUpRightStroke,
  At as AtStroke,
  Bell as BellStroke,
  Bin2 as Bin2Stroke,
  Bold as BoldStroke,
  Building as BuildingStroke,
  Calendar as CalendarStroke,
  ChartColumn as ChartColumnStroke,
  Check as CheckStroke,
  ChevronDown as ChevronDownStroke,
  ChevronLeft as ChevronLeftStroke,
  ChevronRight as ChevronRightStroke,
  ChevronUp as ChevronUpStroke,
  ChevronsUpDown as ChevronsUpDownStroke,
  CircleAlert as CircleAlertStroke,
  CircleCheck as CircleCheckStroke,
  Columns3 as Columns3Stroke,
  Copy as CopyStroke,
  File as FileStroke,
  FileText as FileTextStroke,
  GridSquares as GridSquaresStroke,
  Hash as HashStroke,
  Inbox as InboxStroke,
  Info as InfoStroke,
  Italic as ItalicStroke,
  Layers as LayersStroke,
  LayoutDashboard as LayoutDashboardStroke,
  Link as LinkStroke,
  List as ListStroke,
  LoaderCircle as LoaderCircleStroke,
  Mail as MailStroke,
  MessageSquare as MessageSquareStroke,
  Minus as MinusStroke,
  Monitor as MonitorStroke,
  Moon as MoonStroke,
  MoreHorizontal as MoreHorizontalStroke,
  MoreVertical as MoreVerticalStroke,
  Palette as PaletteStroke,
  PanelRight as PanelRightStroke,
  Pen as PenStroke,
  Play as PlayStroke,
  Plus as PlusStroke,
  Receipt as ReceiptStroke,
  RotateCw as RotateCwStroke,
  Search as SearchStroke,
  Settings as SettingsStroke,
  Smartphone as SmartphoneStroke,
  Sparkles as SparklesStroke,
  SquareArrowOutUpRight as SquareArrowOutUpRightStroke,
  Star as StarStroke,
  Sun as SunStroke,
  Tablet as TabletStroke,
  TriangleAlert as TriangleAlertStroke,
  Underline as UnderlineStroke,
  User as UserStroke,
  Users as UsersStroke,
  Workflow as WorkflowStroke,
  X as XStroke,
  Heading1 as Heading1Stroke,
  Heading2 as Heading2Stroke,
  Heading3 as Heading3Stroke,
  Highlighter as HighlighterStroke,
  History as HistoryStroke,
  ListOrdered as ListOrderedStroke,
  MessageSquareDot as MessageSquareDotStroke,
  Redo as RedoStroke,
  Strikethrough as StrikethroughStroke,
  Maximize as MaximizeStroke,
  Minimize as MinimizeStroke,
  FaceSmilePlus as FaceSmilePlusStroke,
  GripVertical as GripVerticalStroke,
  AlarmClock as AlarmClockStroke,
  CalendarClock as CalendarClockStroke,
  Eraser as EraserStroke,
  GitCommitHorizontal as GitCommitHorizontalStroke,
  PenLine as PenLineStroke,
  Timer as TimerStroke,
  ZapOff as ZapOffStroke,
  HandOpen as HandOpenStroke,
  HeartHandshake as HeartHandshakeStroke,
  LayoutColumns as LayoutColumnsStroke,
  LibraryBig as LibraryBigStroke,
  Message as MessageStroke,
  Scroll as ScrollStroke,
  TextQuote as TextQuoteStroke,
  UserCheck as UserCheckStroke,
  UserX as UserXStroke,
  ArrowDownRight as ArrowDownRightStroke,
  BadgeCheck as BadgeCheckStroke,
  Ban as BanStroke,
  BarChart2 as BarChart2Stroke,
  BellRing as BellRingStroke,
  Bookmark as BookmarkStroke,
  Bot as BotStroke,
  Braces as BracesStroke,
  CalendarDays as CalendarDaysStroke,
  ChartSpline as ChartSplineStroke,
  CircleDashed as CircleDashedStroke,
  CircleDot as CircleDotStroke,
  Clipboard as ClipboardStroke,
  CodeXml as CodeXmlStroke,
  Database as DatabaseStroke,
  Feather as FeatherStroke,
  Filter as FilterStroke,
  HardDrive as HardDriveStroke,
  Heart as HeartStroke,
  Laptop as LaptopStroke,
  ListChecks as ListChecksStroke,
  LogOut as LogOutStroke,
  MapPin as MapPinStroke,
  Megaphone as MegaphoneStroke,
  Menu as MenuStroke,
  NotebookPen as NotebookPenStroke,
  PanelsTopLeft as PanelsTopLeftStroke,
  Paperclip as PaperclipStroke,
  Pin as PinStroke,
  Repeat2 as Repeat2Stroke,
  Share as ShareStroke,
  Shield as ShieldStroke,
  ShieldAlert as ShieldAlertStroke,
  ShoppingBag as ShoppingBagStroke,
  Square as SquareStroke,
  SquarePen as SquarePenStroke,
  SquareTerminal as SquareTerminalStroke,
  Telescope as TelescopeStroke,
  ThumbsUp as ThumbsUpStroke,
  Truck as TruckStroke,
  UserCog as UserCogStroke,
  UserMinus as UserMinusStroke,
  UserPlus as UserPlusStroke,
  Wallet as WalletStroke,
  WifiExclamation as WifiExclamationStroke,
  FingerprintPattern as FingerprintPatternStroke,
  MountainSnow as MountainSnowStroke,
  BookOpen as BookOpenStroke,
  CirclePause as CirclePauseStroke,
  Clock as ClockStroke,
  CloudOff as CloudOffStroke,
  CornerDownLeft as CornerDownLeftStroke,
  CreditCard as CreditCardStroke,
  FileSpreadsheet as FileSpreadsheetStroke,
  Flag as FlagStroke,
  Gauge as GaugeStroke,
  House as HouseStroke,
  KeyRound as KeyRoundStroke,
  ListFilter as ListFilterStroke,
  LogIn as LogInStroke,
  MailCheck as MailCheckStroke,
  MailOpen as MailOpenStroke,
  PartyPopper as PartyPopperStroke,
  PencilRuler as PencilRulerStroke,
  Rss as RssStroke,
  SearchX as SearchXStroke,
  ShieldCheck as ShieldCheckStroke,
  TrendingUp as TrendingUpStroke,
  Wrench as WrenchStroke,
  ClipboardPaste as ClipboardPasteStroke,
  Eye as EyeStroke,
  EyeOff as EyeOffStroke,
  FastForward as FastForwardStroke,
  Reply as ReplyStroke,
  ReplyAll as ReplyAllStroke,
  Forward as ForwardStroke,
  FileCode as FileCodeStroke,
  FileCog as FileCogStroke,
  FileImage as FileImageStroke,
  FileLock as FileLockStroke,
  FileTerminal as FileTerminalStroke,
  FileType as FileTypeStroke,
  FlaskConical as FlaskConicalStroke,
  Folder as FolderStroke,
  FolderOpen as FolderOpenStroke,
  GitBranch as GitBranchStroke,
  GitCompareArrows as GitCompareArrowsStroke,
  GitMerge as GitMergeStroke,
  Globe as GlobeStroke,
  Hammer as HammerStroke,
  Lock as LockStroke,
  Package as PackageStroke,
  Rocket as RocketStroke,
  Tag as TagStroke,
  Undo as UndoStroke,
  Webhook as WebhookStroke,
  TextWrap as TextWrapStroke,
  Flame as FlameStroke,
  Trophy as TrophyStroke,
  Send as SendStroke,
  OctagonAlert as OctagonAlertStroke,
  ArrowUp as ArrowUpStroke,
  ArrowDown as ArrowDownStroke,
  CircleX as CircleXStroke,
  Minimize2 as Minimize2Stroke,
  Download as DownloadStroke,
  CloudUpload as CloudUploadStroke,
  DoubleCheck as DoubleCheckStroke,
  Image as ImageStroke,
  Pause as PauseStroke,
  RotateCcw as RotateCcwStroke,
} from "@keyline-icons/react";

/**
 * The one door to icons: Keyline Icons, drawn on a 24px grid. Components
 * and previews import icons from here, never from the package, so the set
 * and its default style change in one place.
 *
 * `variant` picks the style. Duotone is the default; fill marks an active
 * or selected state; stroke suits dense, small UI. The duotone's second
 * tone comes from --icon-tone in global.css.
 */
export type IconVariant = "duotone" | "fill" | "stroke";

export type IconProps = React.ComponentProps<"svg"> & { size?: number | string; variant?: IconVariant };

export type Icon = React.ComponentType<IconProps>;

type Drawing = React.ComponentType<React.ComponentProps<"svg"> & { size?: number | string }>;

function icon(name: string, styles: Record<IconVariant, Drawing>): Icon {
  function KeylineIcon({ variant = "duotone", ...props }: IconProps) {
    const Drawing = styles[variant];
    return <Drawing data-icon={variant} {...props} />;
  }
  KeylineIcon.displayName = name;
  return KeylineIcon;
}

export const ArchiveIcon = icon("ArchiveIcon", { duotone: ArchiveDuotone, fill: ArchiveFill, stroke: ArchiveStroke });
export const ArrowLeftIcon = icon("ArrowLeftIcon", { duotone: ArrowLeftDuotone, fill: ArrowLeftFill, stroke: ArrowLeftStroke });
export const ArrowRightIcon = icon("ArrowRightIcon", { duotone: ArrowRightDuotone, fill: ArrowRightFill, stroke: ArrowRightStroke });
export const ArrowUpRightIcon = icon("ArrowUpRightIcon", { duotone: ArrowUpRightDuotone, fill: ArrowUpRightFill, stroke: ArrowUpRightStroke });
export const AtSignIcon = icon("AtSignIcon", { duotone: AtDuotone, fill: AtFill, stroke: AtStroke });
export const BellIcon = icon("BellIcon", { duotone: BellDuotone, fill: BellFill, stroke: BellStroke });
export const BoldIcon = icon("BoldIcon", { duotone: BoldDuotone, fill: BoldFill, stroke: BoldStroke });
export const BuildingIcon = icon("BuildingIcon", { duotone: BuildingDuotone, fill: BuildingFill, stroke: BuildingStroke });
export const CalendarIcon = icon("CalendarIcon", { duotone: CalendarDuotone, fill: CalendarFill, stroke: CalendarStroke });
export const ChartColumnIcon = icon("ChartColumnIcon", { duotone: ChartColumnDuotone, fill: ChartColumnFill, stroke: ChartColumnStroke });
export const CheckIcon = icon("CheckIcon", { duotone: CheckDuotone, fill: CheckFill, stroke: CheckStroke });
export const ChevronDownIcon = icon("ChevronDownIcon", { duotone: ChevronDownDuotone, fill: ChevronDownFill, stroke: ChevronDownStroke });
export const ChevronLeftIcon = icon("ChevronLeftIcon", { duotone: ChevronLeftDuotone, fill: ChevronLeftFill, stroke: ChevronLeftStroke });
export const ChevronRightIcon = icon("ChevronRightIcon", { duotone: ChevronRightDuotone, fill: ChevronRightFill, stroke: ChevronRightStroke });
export const ChevronUpIcon = icon("ChevronUpIcon", { duotone: ChevronUpDuotone, fill: ChevronUpFill, stroke: ChevronUpStroke });
export const ChevronsUpDownIcon = icon("ChevronsUpDownIcon", { duotone: ChevronsUpDownDuotone, fill: ChevronsUpDownFill, stroke: ChevronsUpDownStroke });
export const CircleAlertIcon = icon("CircleAlertIcon", { duotone: CircleAlertDuotone, fill: CircleAlertFill, stroke: CircleAlertStroke });
export const CircleCheckIcon = icon("CircleCheckIcon", { duotone: CircleCheckDuotone, fill: CircleCheckFill, stroke: CircleCheckStroke });
export const CopyIcon = icon("CopyIcon", { duotone: CopyDuotone, fill: CopyFill, stroke: CopyStroke });
export const EllipsisIcon = icon("EllipsisIcon", { duotone: MoreHorizontalDuotone, fill: MoreHorizontalFill, stroke: MoreHorizontalStroke });
export const EllipsisVerticalIcon = icon("EllipsisVerticalIcon", { duotone: MoreVerticalDuotone, fill: MoreVerticalFill, stroke: MoreVerticalStroke });
export const ExternalLinkIcon = icon("ExternalLinkIcon", { duotone: SquareArrowOutUpRightDuotone, fill: SquareArrowOutUpRightFill, stroke: SquareArrowOutUpRightStroke });
export const FileIcon = icon("FileIcon", { duotone: FileDuotone, fill: FileFill, stroke: FileStroke });
export const FileTextIcon = icon("FileTextIcon", { duotone: FileTextDuotone, fill: FileTextFill, stroke: FileTextStroke });
export const HashIcon = icon("HashIcon", { duotone: HashDuotone, fill: HashFill, stroke: HashStroke });
export const InboxIcon = icon("InboxIcon", { duotone: InboxDuotone, fill: InboxFill, stroke: InboxStroke });
export const InfoIcon = icon("InfoIcon", { duotone: InfoDuotone, fill: InfoFill, stroke: InfoStroke });
export const ItalicIcon = icon("ItalicIcon", { duotone: ItalicDuotone, fill: ItalicFill, stroke: ItalicStroke });
export const KanbanIcon = icon("KanbanIcon", { duotone: Columns3Duotone, fill: Columns3Fill, stroke: Columns3Stroke });
export const LayersIcon = icon("LayersIcon", { duotone: LayersDuotone, fill: LayersFill, stroke: LayersStroke });
export const LayoutDashboardIcon = icon("LayoutDashboardIcon", { duotone: LayoutDashboardDuotone, fill: LayoutDashboardFill, stroke: LayoutDashboardStroke });
export const LayoutGridIcon = icon("LayoutGridIcon", { duotone: GridSquaresDuotone, fill: GridSquaresFill, stroke: GridSquaresStroke });
export const LinkIcon = icon("LinkIcon", { duotone: LinkDuotone, fill: LinkFill, stroke: LinkStroke });
export const ListIcon = icon("ListIcon", { duotone: ListDuotone, fill: ListFill, stroke: ListStroke });
export const Loader2Icon = icon("Loader2Icon", { duotone: LoaderCircleDuotone, fill: LoaderCircleFill, stroke: LoaderCircleStroke });
export const LoaderCircleIcon = icon("LoaderCircleIcon", { duotone: LoaderCircleDuotone, fill: LoaderCircleFill, stroke: LoaderCircleStroke });
export const MailIcon = icon("MailIcon", { duotone: MailDuotone, fill: MailFill, stroke: MailStroke });
export const MessageSquareIcon = icon("MessageSquareIcon", { duotone: MessageSquareDuotone, fill: MessageSquareFill, stroke: MessageSquareStroke });
export const MinusIcon = icon("MinusIcon", { duotone: MinusDuotone, fill: MinusFill, stroke: MinusStroke });
export const MonitorIcon = icon("MonitorIcon", { duotone: MonitorDuotone, fill: MonitorFill, stroke: MonitorStroke });
export const MoonIcon = icon("MoonIcon", { duotone: MoonDuotone, fill: MoonFill, stroke: MoonStroke });
export const MoreHorizontalIcon = icon("MoreHorizontalIcon", { duotone: MoreHorizontalDuotone, fill: MoreHorizontalFill, stroke: MoreHorizontalStroke });
export const PaletteIcon = icon("PaletteIcon", { duotone: PaletteDuotone, fill: PaletteFill, stroke: PaletteStroke });
export const PanelRightIcon = icon("PanelRightIcon", { duotone: PanelRightDuotone, fill: PanelRightFill, stroke: PanelRightStroke });
export const PencilIcon = icon("PencilIcon", { duotone: PenDuotone, fill: PenFill, stroke: PenStroke });
export const PlayIcon = icon("PlayIcon", { duotone: PlayDuotone, fill: PlayFill, stroke: PlayStroke });
export const PlusIcon = icon("PlusIcon", { duotone: PlusDuotone, fill: PlusFill, stroke: PlusStroke });
export const ReceiptIcon = icon("ReceiptIcon", { duotone: ReceiptDuotone, fill: ReceiptFill, stroke: ReceiptStroke });
export const RotateCwIcon = icon("RotateCwIcon", { duotone: RotateCwDuotone, fill: RotateCwFill, stroke: RotateCwStroke });
export const SearchIcon = icon("SearchIcon", { duotone: SearchDuotone, fill: SearchFill, stroke: SearchStroke });
export const SettingsIcon = icon("SettingsIcon", { duotone: SettingsDuotone, fill: SettingsFill, stroke: SettingsStroke });
export const SmartphoneIcon = icon("SmartphoneIcon", { duotone: SmartphoneDuotone, fill: SmartphoneFill, stroke: SmartphoneStroke });
export const SparklesIcon = icon("SparklesIcon", { duotone: SparklesDuotone, fill: SparklesFill, stroke: SparklesStroke });
export const StarIcon = icon("StarIcon", { duotone: StarDuotone, fill: StarFill, stroke: StarStroke });
export const SunIcon = icon("SunIcon", { duotone: SunDuotone, fill: SunFill, stroke: SunStroke });
export const TabletIcon = icon("TabletIcon", { duotone: TabletDuotone, fill: TabletFill, stroke: TabletStroke });
export const Trash2Icon = icon("Trash2Icon", { duotone: Bin2Duotone, fill: Bin2Fill, stroke: Bin2Stroke });
export const TriangleAlertIcon = icon("TriangleAlertIcon", { duotone: TriangleAlertDuotone, fill: TriangleAlertFill, stroke: TriangleAlertStroke });
export const UnderlineIcon = icon("UnderlineIcon", { duotone: UnderlineDuotone, fill: UnderlineFill, stroke: UnderlineStroke });
export const UserIcon = icon("UserIcon", { duotone: UserDuotone, fill: UserFill, stroke: UserStroke });
export const UsersIcon = icon("UsersIcon", { duotone: UsersDuotone, fill: UsersFill, stroke: UsersStroke });
export const WorkflowIcon = icon("WorkflowIcon", { duotone: WorkflowDuotone, fill: WorkflowFill, stroke: WorkflowStroke });
export const XIcon = icon("XIcon", { duotone: XDuotone, fill: XFill, stroke: XStroke });
export const CloudUploadIcon = icon("CloudUploadIcon", { duotone: CloudUploadDuotone, fill: CloudUploadFill, stroke: CloudUploadStroke });
export const CheckCheckIcon = icon("CheckCheckIcon", { duotone: DoubleCheckDuotone, fill: DoubleCheckFill, stroke: DoubleCheckStroke });
export const ImageIcon = icon("ImageIcon", { duotone: ImageDuotone, fill: ImageFill, stroke: ImageStroke });
export const PauseIcon = icon("PauseIcon", { duotone: PauseDuotone, fill: PauseFill, stroke: PauseStroke });
export const RotateCcwIcon = icon("RotateCcwIcon", { duotone: RotateCcwDuotone, fill: RotateCcwFill, stroke: RotateCcwStroke });
export const UndoIcon = icon("UndoIcon", { duotone: UndoDuotone, fill: UndoFill, stroke: UndoStroke });
export const DownloadIcon = icon("DownloadIcon", { duotone: DownloadDuotone, fill: DownloadFill, stroke: DownloadStroke });
export const CircleXIcon = icon("CircleXIcon", { duotone: CircleXDuotone, fill: CircleXFill, stroke: CircleXStroke });
export const ShrinkIcon = icon("ShrinkIcon", { duotone: Minimize2Duotone, fill: Minimize2Fill, stroke: Minimize2Stroke });
export const FlameIcon = icon("FlameIcon", { duotone: FlameDuotone, fill: FlameFill, stroke: FlameStroke });
export const TrophyIcon = icon("TrophyIcon", { duotone: TrophyDuotone, fill: TrophyFill, stroke: TrophyStroke });
export const SendIcon = icon("SendIcon", { duotone: SendDuotone, fill: SendFill, stroke: SendStroke });
export const OctagonAlertIcon = icon("OctagonAlertIcon", { duotone: OctagonAlertDuotone, fill: OctagonAlertFill, stroke: OctagonAlertStroke });
export const ArrowUpIcon = icon("ArrowUpIcon", { duotone: ArrowUpDuotone, fill: ArrowUpFill, stroke: ArrowUpStroke });
export const ArrowDownIcon = icon("ArrowDownIcon", { duotone: ArrowDownDuotone, fill: ArrowDownFill, stroke: ArrowDownStroke });
export const ClipboardPasteIcon = icon("ClipboardPasteIcon", { duotone: ClipboardPasteDuotone, fill: ClipboardPasteFill, stroke: ClipboardPasteStroke });
export const EyeIcon = icon("EyeIcon", { duotone: EyeDuotone, fill: EyeFill, stroke: EyeStroke });
export const EyeOffIcon = icon("EyeOffIcon", { duotone: EyeOffDuotone, fill: EyeOffFill, stroke: EyeOffStroke });
export const FastForwardIcon = icon("FastForwardIcon", { duotone: FastForwardDuotone, fill: FastForwardFill, stroke: FastForwardStroke });
export const ReplyIcon = icon("ReplyIcon", { duotone: ReplyDuotone, fill: ReplyFill, stroke: ReplyStroke });
export const ReplyAllIcon = icon("ReplyAllIcon", { duotone: ReplyAllDuotone, fill: ReplyAllFill, stroke: ReplyAllStroke });
export const ForwardIcon = icon("ForwardIcon", { duotone: ForwardDuotone, fill: ForwardFill, stroke: ForwardStroke });
export const FileBracesIcon = icon("FileBracesIcon", { duotone: FileCodeDuotone, fill: FileCodeFill, stroke: FileCodeStroke });
export const FileCodeIcon = icon("FileCodeIcon", { duotone: FileCodeDuotone, fill: FileCodeFill, stroke: FileCodeStroke });
export const FileCogIcon = icon("FileCogIcon", { duotone: FileCogDuotone, fill: FileCogFill, stroke: FileCogStroke });
export const FileImageIcon = icon("FileImageIcon", { duotone: FileImageDuotone, fill: FileImageFill, stroke: FileImageStroke });
export const FileLockIcon = icon("FileLockIcon", { duotone: FileLockDuotone, fill: FileLockFill, stroke: FileLockStroke });
export const FileTerminalIcon = icon("FileTerminalIcon", { duotone: FileTerminalDuotone, fill: FileTerminalFill, stroke: FileTerminalStroke });
export const FileTypeIcon = icon("FileTypeIcon", { duotone: FileTypeDuotone, fill: FileTypeFill, stroke: FileTypeStroke });
export const FlaskConicalIcon = icon("FlaskConicalIcon", { duotone: FlaskConicalDuotone, fill: FlaskConicalFill, stroke: FlaskConicalStroke });
export const FolderIcon = icon("FolderIcon", { duotone: FolderDuotone, fill: FolderFill, stroke: FolderStroke });
export const FolderOpenIcon = icon("FolderOpenIcon", { duotone: FolderOpenDuotone, fill: FolderOpenFill, stroke: FolderOpenStroke });
export const GitBranchIcon = icon("GitBranchIcon", { duotone: GitBranchDuotone, fill: GitBranchFill, stroke: GitBranchStroke });
export const GitCompareArrowsIcon = icon("GitCompareArrowsIcon", { duotone: GitCompareArrowsDuotone, fill: GitCompareArrowsFill, stroke: GitCompareArrowsStroke });
export const GitMergeIcon = icon("GitMergeIcon", { duotone: GitMergeDuotone, fill: GitMergeFill, stroke: GitMergeStroke });
export const GlobeIcon = icon("GlobeIcon", { duotone: GlobeDuotone, fill: GlobeFill, stroke: GlobeStroke });
export const HammerIcon = icon("HammerIcon", { duotone: HammerDuotone, fill: HammerFill, stroke: HammerStroke });
export const LockIcon = icon("LockIcon", { duotone: LockDuotone, fill: LockFill, stroke: LockStroke });
export const PackageIcon = icon("PackageIcon", { duotone: PackageDuotone, fill: PackageFill, stroke: PackageStroke });
export const RocketIcon = icon("RocketIcon", { duotone: RocketDuotone, fill: RocketFill, stroke: RocketStroke });
export const TagIcon = icon("TagIcon", { duotone: TagDuotone, fill: TagFill, stroke: TagStroke });
export const Undo2Icon = icon("Undo2Icon", { duotone: UndoDuotone, fill: UndoFill, stroke: UndoStroke });
export const WebhookIcon = icon("WebhookIcon", { duotone: WebhookDuotone, fill: WebhookFill, stroke: WebhookStroke });
export const WrapTextIcon = icon("WrapTextIcon", { duotone: TextWrapDuotone, fill: TextWrapFill, stroke: TextWrapStroke });
export const BookOpenIcon = icon("BookOpenIcon", { duotone: BookOpenDuotone, fill: BookOpenFill, stroke: BookOpenStroke });
export const Building2Icon = icon("Building2Icon", { duotone: BuildingDuotone, fill: BuildingFill, stroke: BuildingStroke });
export const CirclePauseIcon = icon("CirclePauseIcon", { duotone: CirclePauseDuotone, fill: CirclePauseFill, stroke: CirclePauseStroke });
export const ClockIcon = icon("ClockIcon", { duotone: ClockDuotone, fill: ClockFill, stroke: ClockStroke });
export const CloudOffIcon = icon("CloudOffIcon", { duotone: CloudOffDuotone, fill: CloudOffFill, stroke: CloudOffStroke });
export const CornerDownLeftIcon = icon("CornerDownLeftIcon", { duotone: CornerDownLeftDuotone, fill: CornerDownLeftFill, stroke: CornerDownLeftStroke });
export const CreditCardIcon = icon("CreditCardIcon", { duotone: CreditCardDuotone, fill: CreditCardFill, stroke: CreditCardStroke });
export const FileSpreadsheetIcon = icon("FileSpreadsheetIcon", { duotone: FileSpreadsheetDuotone, fill: FileSpreadsheetFill, stroke: FileSpreadsheetStroke });
export const FlagIcon = icon("FlagIcon", { duotone: FlagDuotone, fill: FlagFill, stroke: FlagStroke });
export const GaugeIcon = icon("GaugeIcon", { duotone: GaugeDuotone, fill: GaugeFill, stroke: GaugeStroke });
export const HouseIcon = icon("HouseIcon", { duotone: HouseDuotone, fill: HouseFill, stroke: HouseStroke });
export const KeyRoundIcon = icon("KeyRoundIcon", { duotone: KeyRoundDuotone, fill: KeyRoundFill, stroke: KeyRoundStroke });
export const ListFilterIcon = icon("ListFilterIcon", { duotone: ListFilterDuotone, fill: ListFilterFill, stroke: ListFilterStroke });
export const LogInIcon = icon("LogInIcon", { duotone: LogInDuotone, fill: LogInFill, stroke: LogInStroke });
export const MailCheckIcon = icon("MailCheckIcon", { duotone: MailCheckDuotone, fill: MailCheckFill, stroke: MailCheckStroke });
export const MailOpenIcon = icon("MailOpenIcon", { duotone: MailOpenDuotone, fill: MailOpenFill, stroke: MailOpenStroke });
export const PartyPopperIcon = icon("PartyPopperIcon", { duotone: PartyPopperDuotone, fill: PartyPopperFill, stroke: PartyPopperStroke });
export const PencilRulerIcon = icon("PencilRulerIcon", { duotone: PencilRulerDuotone, fill: PencilRulerFill, stroke: PencilRulerStroke });
export const RssIcon = icon("RssIcon", { duotone: RssDuotone, fill: RssFill, stroke: RssStroke });
export const SearchXIcon = icon("SearchXIcon", { duotone: SearchXDuotone, fill: SearchXFill, stroke: SearchXStroke });
export const ShieldCheckIcon = icon("ShieldCheckIcon", { duotone: ShieldCheckDuotone, fill: ShieldCheckFill, stroke: ShieldCheckStroke });
export const TrendingUpIcon = icon("TrendingUpIcon", { duotone: TrendingUpDuotone, fill: TrendingUpFill, stroke: TrendingUpStroke });
export const WrenchIcon = icon("WrenchIcon", { duotone: WrenchDuotone, fill: WrenchFill, stroke: WrenchStroke });
export const FingerprintIcon = icon("FingerprintIcon", { duotone: FingerprintPatternDuotone, fill: FingerprintPatternFill, stroke: FingerprintPatternStroke });
export const MountainIcon = icon("MountainIcon", { duotone: MountainSnowDuotone, fill: MountainSnowFill, stroke: MountainSnowStroke });
export const WifiOffIcon = icon("WifiOffIcon", { duotone: WifiExclamationDuotone, fill: WifiExclamationFill, stroke: WifiExclamationStroke });
export const ArrowDownRightIcon = icon("ArrowDownRightIcon", { duotone: ArrowDownRightDuotone, fill: ArrowDownRightFill, stroke: ArrowDownRightStroke });
export const BadgeCheckIcon = icon("BadgeCheckIcon", { duotone: BadgeCheckDuotone, fill: BadgeCheckFill, stroke: BadgeCheckStroke });
export const BanIcon = icon("BanIcon", { duotone: BanDuotone, fill: BanFill, stroke: BanStroke });
export const BarChart2Icon = icon("BarChart2Icon", { duotone: BarChart2Duotone, fill: BarChart2Fill, stroke: BarChart2Stroke });
export const BellRingIcon = icon("BellRingIcon", { duotone: BellRingDuotone, fill: BellRingFill, stroke: BellRingStroke });
export const BookmarkIcon = icon("BookmarkIcon", { duotone: BookmarkDuotone, fill: BookmarkFill, stroke: BookmarkStroke });
export const BotIcon = icon("BotIcon", { duotone: BotDuotone, fill: BotFill, stroke: BotStroke });
export const BracesIcon = icon("BracesIcon", { duotone: BracesDuotone, fill: BracesFill, stroke: BracesStroke });
export const CalendarDaysIcon = icon("CalendarDaysIcon", { duotone: CalendarDaysDuotone, fill: CalendarDaysFill, stroke: CalendarDaysStroke });
export const ChartSplineIcon = icon("ChartSplineIcon", { duotone: ChartSplineDuotone, fill: ChartSplineFill, stroke: ChartSplineStroke });
export const CircleDashedIcon = icon("CircleDashedIcon", { duotone: CircleDashedDuotone, fill: CircleDashedFill, stroke: CircleDashedStroke });
export const CircleDotIcon = icon("CircleDotIcon", { duotone: CircleDotDuotone, fill: CircleDotFill, stroke: CircleDotStroke });
export const ClipboardIcon = icon("ClipboardIcon", { duotone: ClipboardDuotone, fill: ClipboardFill, stroke: ClipboardStroke });
export const CodeXmlIcon = icon("CodeXmlIcon", { duotone: CodeXmlDuotone, fill: CodeXmlFill, stroke: CodeXmlStroke });
export const DatabaseIcon = icon("DatabaseIcon", { duotone: DatabaseDuotone, fill: DatabaseFill, stroke: DatabaseStroke });
export const FeatherIcon = icon("FeatherIcon", { duotone: FeatherDuotone, fill: FeatherFill, stroke: FeatherStroke });
export const FilterIcon = icon("FilterIcon", { duotone: FilterDuotone, fill: FilterFill, stroke: FilterStroke });
export const HardDriveIcon = icon("HardDriveIcon", { duotone: HardDriveDuotone, fill: HardDriveFill, stroke: HardDriveStroke });
export const HeartIcon = icon("HeartIcon", { duotone: HeartDuotone, fill: HeartFill, stroke: HeartStroke });
export const LaptopIcon = icon("LaptopIcon", { duotone: LaptopDuotone, fill: LaptopFill, stroke: LaptopStroke });
export const ListChecksIcon = icon("ListChecksIcon", { duotone: ListChecksDuotone, fill: ListChecksFill, stroke: ListChecksStroke });
export const LogOutIcon = icon("LogOutIcon", { duotone: LogOutDuotone, fill: LogOutFill, stroke: LogOutStroke });
export const MapPinIcon = icon("MapPinIcon", { duotone: MapPinDuotone, fill: MapPinFill, stroke: MapPinStroke });
export const MegaphoneIcon = icon("MegaphoneIcon", { duotone: MegaphoneDuotone, fill: MegaphoneFill, stroke: MegaphoneStroke });
export const MenuIcon = icon("MenuIcon", { duotone: MenuDuotone, fill: MenuFill, stroke: MenuStroke });
export const NotebookPenIcon = icon("NotebookPenIcon", { duotone: NotebookPenDuotone, fill: NotebookPenFill, stroke: NotebookPenStroke });
export const PanelsTopLeftIcon = icon("PanelsTopLeftIcon", { duotone: PanelsTopLeftDuotone, fill: PanelsTopLeftFill, stroke: PanelsTopLeftStroke });
export const PaperclipIcon = icon("PaperclipIcon", { duotone: PaperclipDuotone, fill: PaperclipFill, stroke: PaperclipStroke });
export const PinIcon = icon("PinIcon", { duotone: PinDuotone, fill: PinFill, stroke: PinStroke });
export const Repeat2Icon = icon("Repeat2Icon", { duotone: Repeat2Duotone, fill: Repeat2Fill, stroke: Repeat2Stroke });
export const ShareIcon = icon("ShareIcon", { duotone: ShareDuotone, fill: ShareFill, stroke: ShareStroke });
export const ShieldAlertIcon = icon("ShieldAlertIcon", { duotone: ShieldAlertDuotone, fill: ShieldAlertFill, stroke: ShieldAlertStroke });
export const ShieldIcon = icon("ShieldIcon", { duotone: ShieldDuotone, fill: ShieldFill, stroke: ShieldStroke });
export const ShoppingBagIcon = icon("ShoppingBagIcon", { duotone: ShoppingBagDuotone, fill: ShoppingBagFill, stroke: ShoppingBagStroke });
export const SquareIcon = icon("SquareIcon", { duotone: SquareDuotone, fill: SquareFill, stroke: SquareStroke });
export const SquarePenIcon = icon("SquarePenIcon", { duotone: SquarePenDuotone, fill: SquarePenFill, stroke: SquarePenStroke });
export const SquareTerminalIcon = icon("SquareTerminalIcon", { duotone: SquareTerminalDuotone, fill: SquareTerminalFill, stroke: SquareTerminalStroke });
export const TelescopeIcon = icon("TelescopeIcon", { duotone: TelescopeDuotone, fill: TelescopeFill, stroke: TelescopeStroke });
export const ThumbsUpIcon = icon("ThumbsUpIcon", { duotone: ThumbsUpDuotone, fill: ThumbsUpFill, stroke: ThumbsUpStroke });
export const TruckIcon = icon("TruckIcon", { duotone: TruckDuotone, fill: TruckFill, stroke: TruckStroke });
export const UserCogIcon = icon("UserCogIcon", { duotone: UserCogDuotone, fill: UserCogFill, stroke: UserCogStroke });
export const UserMinusIcon = icon("UserMinusIcon", { duotone: UserMinusDuotone, fill: UserMinusFill, stroke: UserMinusStroke });
export const UserPlusIcon = icon("UserPlusIcon", { duotone: UserPlusDuotone, fill: UserPlusFill, stroke: UserPlusStroke });
export const WalletIcon = icon("WalletIcon", { duotone: WalletDuotone, fill: WalletFill, stroke: WalletStroke });
export const ScrollTextIcon = icon("ScrollTextIcon", { duotone: ScrollDuotone, fill: ScrollFill, stroke: ScrollStroke });
export const UserRoundCheckIcon = icon("UserRoundCheckIcon", { duotone: UserCheckDuotone, fill: UserCheckFill, stroke: UserCheckStroke });
export const UserRoundXIcon = icon("UserRoundXIcon", { duotone: UserXDuotone, fill: UserXFill, stroke: UserXStroke });
export const LibraryIcon = icon("LibraryIcon", { duotone: LibraryBigDuotone, fill: LibraryBigFill, stroke: LibraryBigStroke });
export const SquareKanbanIcon = icon("SquareKanbanIcon", { duotone: LayoutColumnsDuotone, fill: LayoutColumnsFill, stroke: LayoutColumnsStroke });
export const HandIcon = icon("HandIcon", { duotone: HandOpenDuotone, fill: HandOpenFill, stroke: HandOpenStroke });
export const MessageSquareQuoteIcon = icon("MessageSquareQuoteIcon", { duotone: TextQuoteDuotone, fill: TextQuoteFill, stroke: TextQuoteStroke });
export const MessageCircleIcon = icon("MessageCircleIcon", { duotone: MessageDuotone, fill: MessageFill, stroke: MessageStroke });
export const HandshakeIcon = icon("HandshakeIcon", { duotone: HeartHandshakeDuotone, fill: HeartHandshakeFill, stroke: HeartHandshakeStroke });
export const AlarmClockIcon = icon("AlarmClockIcon", { duotone: AlarmClockDuotone, fill: AlarmClockFill, stroke: AlarmClockStroke });
export const CalendarClockIcon = icon("CalendarClockIcon", { duotone: CalendarClockDuotone, fill: CalendarClockFill, stroke: CalendarClockStroke });
export const EraserIcon = icon("EraserIcon", { duotone: EraserDuotone, fill: EraserFill, stroke: EraserStroke });
export const GitCommitHorizontalIcon = icon("GitCommitHorizontalIcon", { duotone: GitCommitHorizontalDuotone, fill: GitCommitHorizontalFill, stroke: GitCommitHorizontalStroke });
export const PenLineIcon = icon("PenLineIcon", { duotone: PenLineDuotone, fill: PenLineFill, stroke: PenLineStroke });
export const TimerIcon = icon("TimerIcon", { duotone: TimerDuotone, fill: TimerFill, stroke: TimerStroke });
export const ZapOffIcon = icon("ZapOffIcon", { duotone: ZapOffDuotone, fill: ZapOffFill, stroke: ZapOffStroke });
export const PenSquareIcon = icon("PenSquareIcon", { duotone: SquarePenDuotone, fill: SquarePenFill, stroke: SquarePenStroke });
export const GripVerticalIcon = icon("GripVerticalIcon", { duotone: GripVerticalDuotone, fill: GripVerticalFill, stroke: GripVerticalStroke });
export const SmilePlusIcon = icon("SmilePlusIcon", { duotone: FaceSmilePlusDuotone, fill: FaceSmilePlusFill, stroke: FaceSmilePlusStroke });
export const MaximizeIcon = icon("MaximizeIcon", { duotone: MaximizeDuotone, fill: MaximizeFill, stroke: MaximizeStroke });
export const MinimizeIcon = icon("MinimizeIcon", { duotone: MinimizeDuotone, fill: MinimizeFill, stroke: MinimizeStroke });
export const StrikethroughIcon = icon("StrikethroughIcon", { duotone: StrikethroughDuotone, fill: StrikethroughFill, stroke: StrikethroughStroke });
export const HighlighterIcon = icon("HighlighterIcon", { duotone: HighlighterDuotone, fill: HighlighterFill, stroke: HighlighterStroke });
export const HistoryIcon = icon("HistoryIcon", { duotone: HistoryDuotone, fill: HistoryFill, stroke: HistoryStroke });
export const Heading1Icon = icon("Heading1Icon", { duotone: Heading1Duotone, fill: Heading1Fill, stroke: Heading1Stroke });
export const Heading2Icon = icon("Heading2Icon", { duotone: Heading2Duotone, fill: Heading2Fill, stroke: Heading2Stroke });
export const Heading3Icon = icon("Heading3Icon", { duotone: Heading3Duotone, fill: Heading3Fill, stroke: Heading3Stroke });
export const ListOrderedIcon = icon("ListOrderedIcon", { duotone: ListOrderedDuotone, fill: ListOrderedFill, stroke: ListOrderedStroke });
export const RedoIcon = icon("RedoIcon", { duotone: RedoDuotone, fill: RedoFill, stroke: RedoStroke });
export const TextQuoteIcon = icon("TextQuoteIcon", { duotone: TextQuoteDuotone, fill: TextQuoteFill, stroke: TextQuoteStroke });
export const MessageSquareDotIcon = icon("MessageSquareDotIcon", { duotone: MessageSquareDotDuotone, fill: MessageSquareDotFill, stroke: MessageSquareDotStroke });
