import type { ReactElement } from "react";
import {
  FLATICON_ICON_IDS,
  FLATICON_SPRITE_HREF,
  FlaticonIcon,
  type FlaticonIconId,
  type FlaticonIconProps,
} from "./FlaticonIcon";

export {
  FLATICON_ICON_IDS,
  FLATICON_SPRITE_HREF,
  FlaticonIcon,
  type FlaticonIconId,
  type FlaticonIconProps,
};

export type FlaticonNamedIconProps = Omit<FlaticonIconProps, "name">;
export type FlaticonIconComponent = (
  props: FlaticonNamedIconProps
) => ReactElement;

function createFlaticonIcon(
  name: FlaticonIconId,
  displayName: string
): FlaticonIconComponent {
  function NamedFlaticonIcon(props: FlaticonNamedIconProps): ReactElement {
    return <FlaticonIcon name={name} {...props} />;
  }
  NamedFlaticonIcon.displayName = displayName;
  return NamedFlaticonIcon;
}

export const AlertCircle = createFlaticonIcon(
  "fi-rr-exclamation",
  "FlaticonAlertCircle"
);
export const AlertTriangle = createFlaticonIcon(
  "fi-rr-triangle-warning",
  "FlaticonAlertTriangle"
);
export const Archive = createFlaticonIcon("fi-rr-archive", "FlaticonArchive");
export const ArrowDown = createFlaticonIcon(
  "fi-rr-arrow-small-down",
  "FlaticonArrowDown"
);
export const ArrowLeft = createFlaticonIcon(
  "fi-rr-arrow-small-left",
  "FlaticonArrowLeft"
);
export const ArrowRight = createFlaticonIcon(
  "fi-rr-arrow-small-right",
  "FlaticonArrowRight"
);
export const ArrowUp = createFlaticonIcon(
  "fi-rr-arrow-small-up",
  "FlaticonArrowUp"
);
export const Ban = createFlaticonIcon("fi-rr-ban", "FlaticonBan");
export const BookOpen = createFlaticonIcon(
  "fi-rr-book-open-cover",
  "FlaticonBookOpen"
);
export const Bookmark = createFlaticonIcon("fi-rr-bookmark", "FlaticonBookmark");
export const BookmarkCheck = createFlaticonIcon(
  "fi-sr-bookmark",
  "FlaticonBookmarkCheck"
);
export const Check = createFlaticonIcon("fi-rr-check", "FlaticonCheck");
export const CheckCircle2 = createFlaticonIcon(
  "fi-rr-check-circle",
  "FlaticonCheckCircle2"
);
export const ChevronLeft = createFlaticonIcon(
  "fi-rr-angle-small-left",
  "FlaticonChevronLeft"
);
export const ChevronRight = createFlaticonIcon(
  "fi-rr-angle-small-right",
  "FlaticonChevronRight"
);
export const ClipboardList = createFlaticonIcon(
  "fi-rr-clipboard-list",
  "FlaticonClipboardList"
);
export const Clock = createFlaticonIcon("fi-rr-clock", "FlaticonClock");
export const Clock3 = createFlaticonIcon("fi-rr-clock-three", "FlaticonClock3");
export const Compass = createFlaticonIcon(
  "fi-rr-map-location-track",
  "FlaticonCompass"
);
export const CopyPlus = createFlaticonIcon(
  "fi-rr-duplicate",
  "FlaticonCopyPlus"
);
export const DatabaseBackup = createFlaticonIcon(
  "fi-rr-database",
  "FlaticonDatabaseBackup"
);
export const Download = createFlaticonIcon("fi-rr-download", "FlaticonDownload");
export const ExternalLink = createFlaticonIcon(
  "fi-rr-arrow-up-right-from-square",
  "FlaticonExternalLink"
);
export const Eye = createFlaticonIcon("fi-rr-eye", "FlaticonEye");
export const EyeOff = createFlaticonIcon("fi-rr-eye-crossed", "FlaticonEyeOff");
export const FileCheck2 = createFlaticonIcon(
  "fi-rr-memo-circle-check",
  "FlaticonFileCheck2"
);
export const FileEdit = createFlaticonIcon(
  "fi-rr-file-edit",
  "FlaticonFileEdit"
);
export const FileText = createFlaticonIcon("fi-rr-document", "FlaticonFileText");
export const Film = createFlaticonIcon(
  "fi-rr-clapperboard-play",
  "FlaticonFilm"
);
export const Filter = createFlaticonIcon("fi-rr-filter", "FlaticonFilter");
export const GraduationCap = createFlaticonIcon(
  "fi-rr-graduation-cap",
  "FlaticonGraduationCap"
);
export const HelpCircle = createFlaticonIcon(
  "fi-rr-quiz-alt",
  "FlaticonHelpCircle"
);
export const Home = createFlaticonIcon("fi-rr-home", "FlaticonHome");
export const Image = createFlaticonIcon("fi-rr-picture", "FlaticonImage");
export const KeyRound = createFlaticonIcon("fi-rr-key", "FlaticonKeyRound");
export const LayoutDashboard = createFlaticonIcon(
  "fi-rr-apps",
  "FlaticonLayoutDashboard"
);
export const LifeBuoy = createFlaticonIcon(
  "fi-rr-life-ring",
  "FlaticonLifeBuoy"
);
export const Link2 = createFlaticonIcon("fi-rr-link-alt", "FlaticonLink2");
export const Lock = createFlaticonIcon("fi-rr-lock", "FlaticonLock");
export const LogOut = createFlaticonIcon("fi-rr-sign-out-alt", "FlaticonLogOut");
export const MapPin = createFlaticonIcon("fi-rr-marker", "FlaticonMapPin");
export const Menu = createFlaticonIcon("fi-rr-menu-burger", "FlaticonMenu");
export const Pause = createFlaticonIcon("fi-rr-pause", "FlaticonPause");
export const PencilLine = createFlaticonIcon(
  "fi-rr-pencil",
  "FlaticonPencilLine"
);
export const Play = createFlaticonIcon("fi-rr-play", "FlaticonPlay");
export const Plus = createFlaticonIcon("fi-rr-plus", "FlaticonPlus");
export const PlusCircle = createFlaticonIcon("fi-rr-add", "FlaticonPlusCircle");
export const RefreshCw = createFlaticonIcon(
  "fi-rr-refresh",
  "FlaticonRefreshCw"
);
export const RotateCcw = createFlaticonIcon(
  "fi-rr-rotate-left",
  "FlaticonRotateCcw"
);
export const Save = createFlaticonIcon("fi-rr-disk", "FlaticonSave");
export const School = createFlaticonIcon("fi-rr-school", "FlaticonSchool");
export const ScrollText = createFlaticonIcon(
  "fi-rr-scroll-document-story",
  "FlaticonScrollText"
);
export const Search = createFlaticonIcon("fi-rr-search", "FlaticonSearch");
export const Send = createFlaticonIcon("fi-rr-paper-plane", "FlaticonSend");
export const Settings = createFlaticonIcon("fi-rr-settings", "FlaticonSettings");
export const ShieldAlert = createFlaticonIcon(
  "fi-rr-shield-exclamation",
  "FlaticonShieldAlert"
);
export const ShieldCheck = createFlaticonIcon(
  "fi-rr-shield-check",
  "FlaticonShieldCheck"
);
export const ShieldOff = createFlaticonIcon(
  "fi-rr-shield-slash",
  "FlaticonShieldOff"
);
export const Sparkles = createFlaticonIcon("fi-rr-sparkles", "FlaticonSparkles");
export const Trash2 = createFlaticonIcon("fi-rr-trash", "FlaticonTrash2");
export const Upload = createFlaticonIcon("fi-rr-upload", "FlaticonUpload");
export const UserCheck = createFlaticonIcon(
  "fi-rr-user-check",
  "FlaticonUserCheck"
);
export const UserPlus = createFlaticonIcon("fi-rr-user-add", "FlaticonUserPlus");
export const UserX = createFlaticonIcon("fi-rr-user-xmark", "FlaticonUserX");
export const Users = createFlaticonIcon("fi-rr-users-alt", "FlaticonUsers");
export const WifiOff = createFlaticonIcon("fi-rr-wifi-slash", "FlaticonWifiOff");
export const Wrench = createFlaticonIcon("fi-rr-wrench-simple", "FlaticonWrench");
export const X = createFlaticonIcon("fi-rr-cross-small", "FlaticonX");
export const XCircle = createFlaticonIcon(
  "fi-rr-cross-circle",
  "FlaticonXCircle"
);
