import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../utils/cn';
import { BRAND_MARK_GEOMETRY, type BrandDirection, type MarkLayer } from './brand-geometry';

export type BrandLogoVariant = 'mark' | 'lockup' | 'wordmark';
export type BrandLogoTone = 'brand' | 'mono' | 'inverse';
export type BrandLogoSize = 'sm' | 'md' | 'lg';

export interface BrandLogoProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  variant?: BrandLogoVariant | undefined;
  tone?: BrandLogoTone | undefined;
  size?: BrandLogoSize | undefined;
  showDomain?: boolean | undefined;
  direction?: BrandDirection | undefined;
  className?: string | undefined;
}

const SIZE_PX: Record<BrandLogoSize, number> = { sm: 20, md: 24, lg: 32 };
const GAP_CLASSES: Record<BrandLogoSize, string> = { sm: 'gap-1.5', md: 'gap-2', lg: 'gap-2.5' };
const WORDMARK_SIZE: Record<BrandLogoSize, string> = { sm: 'text-sm', md: 'text-base', lg: 'text-xl' };
const WRAPPER_TONE: Record<BrandLogoTone, string> = { brand: 'text-ink', mono: 'text-ink', inverse: 'text-[#F9FAFC]' };
const DOMAIN_TONE: Record<BrandLogoTone, string> = { brand: 'text-cobalt', mono: 'text-current opacity-75', inverse: 'text-[#6097FD]' };

function renderMarkLayer(layer: MarkLayer, tone: BrandLogoTone): ReactElement {
  const fill = tone === 'inverse' ? (layer.role === 'cobalt' ? '#6097FD' : '#38C892') : 'currentColor';
  const colorClass = tone === 'brand' ? (layer.role === 'cobalt' ? 'text-cobalt' : 'text-emerald') : undefined;
  return (
    <path
      key={layer.id}
      d={layer.d}
      fill={fill}
      data-color={layer.role}
      {...(colorClass ? { className: colorClass } : {})}
      {...(layer.fillRule ? { fillRule: layer.fillRule } : {})}
    />
  );
}

interface BrandMarkSvgProps {
  direction: BrandDirection;
  isSmall: boolean;
  pixelSize: number;
  tone: BrandLogoTone;
  label?: string | undefined;
}

function BrandMarkSvg({ direction, isSmall, pixelSize, tone, label }: BrandMarkSvgProps): ReactElement {
  const layers = isSmall ? BRAND_MARK_GEOMETRY[direction].small : BRAND_MARK_GEOMETRY[direction].primary;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={pixelSize}
      height={pixelSize}
      fill="none"
      focusable="false"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      data-direction={direction}
      data-cut={isSmall ? 'small' : 'primary'}
      className="shrink-0"
    >
      {layers.map((layer) => renderMarkLayer(layer, tone))}
    </svg>
  );
}

function BrandWordmark({ size, tone, showDomain }: { size: BrandLogoSize; tone: BrandLogoTone; showDomain: boolean }): ReactElement {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-flex items-baseline whitespace-nowrap font-sans font-medium tracking-[-0.02em] leading-none',
        WORDMARK_SIZE[size],
      )}
    >
      <span>
        Jobs<strong className="font-semibold tracking-[-0.025em]">Autopilot</strong>
      </span>
      {showDomain ? (
        <span className={cn('ms-1 font-mono text-[11px] font-medium tracking-normal', DOMAIN_TONE[tone])}>.co</span>
      ) : null}
    </span>
  );
}

export function BrandLogo({
  variant = 'lockup',
  tone = 'brand',
  size = 'md',
  showDomain = false,
  direction = 'flight_delta',
  className,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  ...props
}: BrandLogoProps): ReactElement {
  const showMark = variant !== 'wordmark';
  const showWordmark = variant !== 'mark';
  const markLabel = variant === 'mark' && !ariaHidden ? (ariaLabel ?? 'JobsAutopilot') : undefined;

  return (
    <span
      aria-hidden={ariaHidden}
      className={cn(
        'inline-flex shrink-0 items-center select-none',
        showMark && showWordmark ? GAP_CLASSES[size] : undefined,
        WRAPPER_TONE[tone],
        className,
      )}
      {...props}
    >
      {showMark ? (
        <BrandMarkSvg
          direction={direction}
          isSmall={size === 'sm'}
          pixelSize={SIZE_PX[size]}
          tone={tone}
          label={markLabel}
        />
      ) : null}
      {showWordmark ? <BrandWordmark size={size} tone={tone} showDomain={showDomain} /> : null}
    </span>
  );
}
