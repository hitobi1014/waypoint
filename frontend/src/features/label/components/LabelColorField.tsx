import { Check, Dices } from 'lucide-react';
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
                    'flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110',
                    isSelected &&
                      'ring-primary ring-offset-background ring-2 ring-offset-2',
                  )}
                  style={{ backgroundColor: color }}
                >
                  {isSelected && (
                    <Check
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
          className="border-border size-9 shrink-0 rounded-md border"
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
            <Dices />
          </TooltipTrigger>
          <TooltipContent>랜덤 색상</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};
