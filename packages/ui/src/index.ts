import type { MatchGrade } from '@ja/core/types';

export const UI_DESIGN_SYSTEM_VERSION = '2.0.0' as const;
export const DISPLAY_MATCH_GRADES: readonly MatchGrade[] = ['A', 'B', 'C', 'D', 'F'] as const;

export {
  getMotionTransition,
  guardrailRevealVariants,
  InstrumentMotionConfig,
  type InstrumentMotionConfigProps,
  MOTION_TRANSITIONS,
  type MotionPresetName,
  prefersReducedMotionQuery,
  reducedGuardrailRevealVariants,
  SWIPE_THRESHOLD_PX,
  SWIPE_VELOCITY_THRESHOLD,
} from './motion';

export {
  type DensityContextValue,
  type DensityMode,
  DensityProvider,
  type DensityProviderProps,
  isEditableTarget,
  shouldIgnoreSingleKeyShortcut,
  useDensity,
} from './providers/density-provider';

export { Badge, type BadgeProps, type BadgeVariant } from './primitives/badge';
export { BdiRun, type BdiRunProps } from './primitives/bdi-run';
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './primitives/button';
export {
  type CardAccentEdge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  type CardProps,
  CardTitle,
  type CardVariant,
} from './primitives/card';
export {
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  type CommandPaletteInputProps,
  CommandPaletteItem,
  CommandPaletteList,
  type CommandPaletteProps,
  CommandPaletteSeparator,
  CommandPaletteShortcut,
} from './primitives/command-palette';
export {
  Dialog,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from './primitives/dialog';
export {
  Drawer,
  DrawerClose,
  DrawerContent,
  type DrawerContentProps,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
} from './primitives/drawer';
export {
  DataTable,
  type DataTableProps,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './primitives/table';
export {
  type ToastAction,
  type ToastContextValue,
  type ToastInput,
  ToastProvider,
  type ToastRecord,
  type ToastVariant,
  ToastViewport,
  useToast,
} from './primitives/toast';

export {
  AiDisclosureTag,
  type AiDisclosureStatus,
  type AiDisclosureTagProps,
} from './badges/ai-disclosure-tag';
export { GhostRiskMeter, type GhostRiskMeterProps } from './badges/ghost-risk-meter';
export { GradePill, type GradePillProps } from './badges/grade-pill';
export { VisaSponsorShield, type VisaSponsorShieldProps } from './badges/visa-sponsor-shield';

export {
  getMatchTone,
  getProvenanceTone,
  getStageTone,
  TONE_BADGE_CLASSES,
  type TelemetryTone,
} from './tokens';

export {
  BRAND_MARK_GEOMETRY,
  type BrandDirection,
  BrandLogo,
  type BrandLogoProps,
  type BrandLogoSize,
  type BrandLogoTone,
  type BrandLogoVariant,
  type MarkLayer,
} from './brand';
