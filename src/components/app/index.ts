/**
 * المكونات المشتركة لنظام التصميم الموحد (المسار م2).
 * كل شاشة تبني منها، ولا يصنع أي قسم نسخته الخاصة. عرضها كلها بالنمطين: صفحة /dev/ui في النسخة التجريبية.
 * المرجع: docs/program/DESIGN_SYSTEM.md و docs/DESIGN_COMPONENTS.md
 */
export { PageHeader } from './PageHeader';
export { Panel } from './Panel';
export { PaperCard } from './PaperCard';
export { SectionTag } from './SectionTag';
export { DashedNote } from './DashedNote';
export { Chip, type ChipTone } from './Chip';
export { GradeChip } from './GradeChip';
export { GradePicker } from './GradePicker';
export { Segmented, type SegmentOption } from './Segmented';
export { StatTile } from './StatTile';
export { AppDialog } from './AppDialog';
export { ConfirmDialog, type ConfirmOptions } from './ConfirmDialog';
export { useConfirm } from './useConfirm';
export { usePrompt, type PromptOptions } from './usePrompt';
export { EmptyState, ErrorState, ListSkeleton } from './States';
export { StickyActionBar } from './StickyActionBar';
export { MenuRow } from './MenuRow';
export { BottomTabBar, type BottomTabItem } from './BottomTabBar';
