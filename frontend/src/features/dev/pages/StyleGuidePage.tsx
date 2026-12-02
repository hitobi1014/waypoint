import {
  BadgeSection,
  BodyFontSection,
  BarSection,
  BorderSection,
  ButtonSection,
  ColorSection,
  FormSection,
  IconSection,
  MascotSection,
  MotionSection,
  PanelSection,
  TypeSection,
} from '@/features/dev/components/StyleGuideSections.tsx';

/** 개발 환경 전용 스타일 가이드 (/dev/styleguide). 디자인 시스템의 토큰과 컴포넌트를 한곳에 모아 확인한다. */
const StyleGuidePage = () => (
  <div className="flex flex-col gap-8 p-8">
    <header>
      <h1 className="text-xl">스타일 가이드</h1>
      <p className="text-muted-foreground">
        다크 사이버 RPG + 픽셀 · 개발 환경 전용
      </p>
    </header>
    <ColorSection />
    <TypeSection />
    <BorderSection />
    <ButtonSection />
    <FormSection />
    <BadgeSection />
    <BarSection />
    <PanelSection />
    <IconSection />
    <BodyFontSection />
    <MascotSection />
    <MotionSection />
  </div>
);

export default StyleGuidePage;
