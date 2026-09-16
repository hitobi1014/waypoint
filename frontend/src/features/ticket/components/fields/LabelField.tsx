import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type LabelOption = { label: string; value: string; color: string };
type LabelMultiSelectProps = {
  options: LabelOption[];
  value: string[];
  onChange: (value: string[]) => void;
};

export const LabelField = ({
  value,
  onChange,
  options,
}: LabelMultiSelectProps) => {
  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );
  };

  return (
    <div>
      <Popover>
        <PopoverTrigger render={<Button variant="outline">라벨 추가</Button>} />
        <PopoverContent>
          <Command>
            <CommandList>
              <CommandGroup>
                {options.map((option) => {
                  const isSelected = value.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      onSelect={() => toggle(option.value)}
                    >
                      <span
                        className="mr-2 h-2 w-2 rounded-full"
                        style={{ backgroundColor: option.color }}
                      />
                      {option.label}
                      {isSelected && (
                        <Check className="text-primary ml-auto h-4 w-4" />
                      )}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => {
            const option = options.find((o) => o.value === id);
            if (!option) return null;
            return (
              <Badge key={id} variant="outline" className="gap-1 rounded-full">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: option.color }}
                />
                {option.label}
                <Button
                  type="button"
                  onClick={() => toggle(id)}
                  className="hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
};
