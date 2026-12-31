import type { ComponentType, SVGProps } from 'react';
import { Bookmark } from 'pixelarticons/react/Bookmark.js';
import { Cloud } from 'pixelarticons/react/Cloud.js';
import { Download } from 'pixelarticons/react/Download.js';
import { Filter } from 'pixelarticons/react/Filter.js';
import { Plus } from 'pixelarticons/react/Plus.js';
import { WarningDiamond } from 'pixelarticons/react/WarningDiamond.js';
import { ChevronLeft } from 'pixelarticons/react/ChevronLeft.js';
import { ChevronRight } from 'pixelarticons/react/ChevronRight.js';
import { ChevronDown } from 'pixelarticons/react/ChevronDown.js';
import { ChevronUp } from 'pixelarticons/react/ChevronUp.js';
import { Calendar } from 'pixelarticons/react/Calendar.js';
import { MoreHorizontal } from 'pixelarticons/react/MoreHorizontal.js';
import { Check } from 'pixelarticons/react/Check.js';
import { Trash } from 'pixelarticons/react/Trash.js';
import { Search } from 'pixelarticons/react/Search.js';
import { ListBox } from 'pixelarticons/react/ListBox.js';
import { Folder } from 'pixelarticons/react/Folder.js';
import { Pencil } from 'pixelarticons/react/Pencil.js';
import { ArrowUp } from 'pixelarticons/react/ArrowUp.js';
import { ArrowDown } from 'pixelarticons/react/ArrowDown.js';
import { ArrowLeft } from 'pixelarticons/react/ArrowLeft.js';
import { ArrowRight } from 'pixelarticons/react/ArrowRight.js';
import { ExternalLink } from 'pixelarticons/react/ExternalLink.js';
import { Layout } from 'pixelarticons/react/Layout.js';
import { Label } from 'pixelarticons/react/Label.js';
import { Close } from 'pixelarticons/react/Close.js';
import { Checkbox } from 'pixelarticons/react/Checkbox.js';
import { CheckboxOn } from 'pixelarticons/react/CheckboxOn.js';
import { Circle } from 'pixelarticons/react/Circle.js';
import { Square } from 'pixelarticons/react/Square.js';
import { Play } from 'pixelarticons/react/Play.js';
import { Eye } from 'pixelarticons/react/Eye.js';
import { ArrowBarLeft } from 'pixelarticons/react/ArrowBarLeft.js';
import { ArrowBarRight } from 'pixelarticons/react/ArrowBarRight.js';
import { ArrowsHorizontal } from 'pixelarticons/react/ArrowsHorizontal.js';
import { Zap } from 'pixelarticons/react/Zap.js';
import { Clock } from 'pixelarticons/react/Clock.js';
import { Home } from 'pixelarticons/react/Home.js';
import { Shuffle } from 'pixelarticons/react/Shuffle.js';
import { SortVertical } from 'pixelarticons/react/SortVertical.js';
import { CornerDownLeft } from 'pixelarticons/react/CornerDownLeft.js';
import { Github } from 'pixelarticons/react/Github.js';
import { Login } from 'pixelarticons/react/Login.js';
import { Logout } from 'pixelarticons/react/Logout.js';
import { BookOpen } from 'pixelarticons/react/BookOpen.js';
import { Flag } from 'pixelarticons/react/Flag.js';

/**
 * 픽셀 아이콘 (pixelarticons, MIT, 24px 격자 SVG).
 * 이름 매핑을 한 곳에 모아 두어, lucide-react 사용처를 이 컴포넌트로 하나씩 옮길 수 있다.
 * 24px 격자라 24 / 48px처럼 정수배로 쓸 때 가장 또렷하다.
 */
export const ICONS = {
  plus: Plus,
  book: BookOpen,
  flag: Flag,
  alert: WarningDiamond,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  calendar: Calendar,
  more: MoreHorizontal,
  check: Check,
  trash: Trash,
  search: Search,
  list: ListBox,
  folder: Folder,
  edit: Pencil,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'panel-close': ArrowBarLeft,
  'panel-open': ArrowBarRight,
  'external-link': ExternalLink,
  layout: Layout,
  tag: Label,
  bookmark: Bookmark,
  close: Close,
  checkbox: Checkbox,
  'checkbox-on': CheckboxOn,
  circle: Circle,
  square: Square,
  play: Play,
  eye: Eye,
  level: ArrowsHorizontal,
  cloud: Cloud,
  zap: Zap,
  clock: Clock,
  home: Home,
  shuffle: Shuffle,
  sort: SortVertical,
  enter: CornerDownLeft,
  github: Github,
  login: Login,
  logout: Logout,
  download: Download,
  filter: Filter,
} as const satisfies Record<string, ComponentType<SVGProps<SVGSVGElement>>>;

export type PixelIconName = keyof typeof ICONS;
export const PIXEL_ICON_NAMES = Object.keys(ICONS) as PixelIconName[];
