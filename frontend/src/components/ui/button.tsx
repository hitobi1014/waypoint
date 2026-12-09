import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

// 모바일(md 미만)에서 작은 버튼의 터치 영역을 44px 로 넓힌다. 보이는 크기는 그대로 두고 투명한 ::after 로 영역만 키운다
const HIT_WIDE =
  "max-md:relative max-md:after:absolute max-md:after:top-1/2 max-md:after:left-1/2 max-md:after:h-11 max-md:after:w-full max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2 max-md:after:content-['']";
const HIT_SQUARE =
  "max-md:relative max-md:after:absolute max-md:after:top-1/2 max-md:after:left-1/2 max-md:after:size-11 max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2 max-md:after:content-['']";

// 픽셀 버튼: pixel-border(box-shadow 테두리) + 눌림(active) 시 2px 내려가며 드롭 섀도가 사라진다
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 border-0 pixel-border text-sm whitespace-nowrap transition-none outline-none select-none active:translate-x-0.5 active:translate-y-0.5 active:[--pxb-drop:0_0_0_0_transparent] disabled:pointer-events-none disabled:opacity-50 aria-invalid:[--pxb-color:var(--destructive)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // 강조
        default:
          'pixel-drop bg-primary text-primary-foreground [--pxb-color:var(--px-mint-lo)] hover:bg-px-mint-hi hover:pixel-glow active:bg-px-mint-lo',
        // 기본
        outline:
          'pixel-drop bg-card text-foreground [--pxb-color:var(--px-line-strong)] hover:bg-accent hover:[--pxb-color:var(--px-mint)] aria-expanded:bg-accent',
        secondary:
          'pixel-drop bg-secondary text-secondary-foreground [--pxb-color:var(--px-line)] hover:bg-accent hover:[--pxb-color:var(--px-line-strong)]',
        ghost:
          'bg-transparent text-foreground [--pxb-color:transparent] hover:bg-accent hover:[--pxb-color:var(--px-line)] aria-expanded:bg-accent',
        // 위험
        destructive:
          'pixel-drop bg-tone-danger text-tone-danger-ink [--pxb-color:var(--tone-danger-solid)] hover:bg-tone-danger-solid hover:text-primary-foreground',
        link: 'bg-transparent text-primary [--pxb-color:transparent] underline-offset-4 hover:underline',
      },
      size: {
        default:
          'h-10 px-4 max-md:h-11 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
        xs: `h-6 gap-1 px-2 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 ${HIT_WIDE}`,
        sm: `h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 ${HIT_WIDE}`,
        lg: 'h-12 px-6 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
        icon: 'size-10 max-md:size-11',
        'icon-xs': `size-6 ${HIT_SQUARE}`,
        'icon-sm': `size-8 ${HIT_SQUARE}`,
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
