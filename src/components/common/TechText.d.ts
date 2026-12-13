import type { ComponentType, CSSProperties } from 'react';

interface TechTextProps {
  text?: string;
  fontWeight?: number;
  fontSize?: number;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right';
  reveal?: 'letter' | 'area';
  intro?: 'none' | 'type' | 'assemble' | 'metrics';
  introDuration?: number;
  sweep?: boolean;
  className?: string;
  style?: CSSProperties;
}

declare const TechText: ComponentType<TechTextProps>;

export default TechText;
