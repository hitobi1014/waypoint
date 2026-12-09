import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  LABEL_COLORS_SOFT,
  LABEL_COLORS_STRONG,
} from '@/features/label/constants.ts';
import {
  getContrastTextColor,
  getRandomHexColor,
  isHexColor,
} from '@/lib/color.ts';
import { cn } from '@/lib/utils.ts';

interface LabelColorFieldProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

const PALETTE_ROWS = [LABEL_COLORS_STRONG, LABEL_COLORS_SOFT];

export const LabelColorField = ({
  value,
  onChange,
  onBlur,
}: LabelColorFieldProps) => {
  const selected = value.toUpperCase();

  const handleHexChange = (input: string) => {
    const hex = input.trim();
    onChange(hex && !hex.startsWith('#') ? `#${hex}` : hex);
  };

  return (
    <div className="space-y-3">
      {/* 팔레트 */}
      <div className="space-y-2">
        {PALETTE_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="flex justify-between">
            {row.map((color) => {
              const isSelected = selected === color;
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={color}
                  aria-pressed={isSelected}
                  onClick={() => onChange(color)}
                  className={cn(
                    'pixel-border flex size-7 items-center justify-center [--pxb-color:transparent] hover:[--pxb-color:var(--px-text-dim)] max-md:size-9',
                    isSelected && '[--pxb-color:var(--px-mint)]',
                  )}
                  style={{ backgroundColor: color }}
                >
                  {isSelected && (
                    <PixelIcon
                      name="check"
                      className="size-4"
                      style={{ color: getContrastTextColor(color) }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* 색상 칩 + HEX 입력 + 랜덤 */}
      <div className="flex items-center gap-2">
        <span
          className="pixel-border pixel-border-strong size-9 shrink-0"
          style={{ backgroundColor: isHexColor(value) ? value : undefined }}
        />
        <Input
          value={value}
          onChange={(e) => handleHexChange(e.target.value)}
          onBlur={onBlur}
          maxLength={7}
          placeholder="#1D4ED8"
          aria-label="HEX 색상"
          className="font-mono uppercase"
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label="랜덤 색상"
                onClick={() => onChange(getRandomHexColor())}
              />
            }
          >
            <PixelIcon name="shuffle" />
          </TooltipTrigger>
          <TooltipContent>랜덤 색상</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};
