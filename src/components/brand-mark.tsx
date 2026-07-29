import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

export function BrandMark({ size = 44 }: { size?: number }) {
  const theme = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 1024 1024">
        <Rect width="1024" height="1024" rx="224" fill={theme.primary} />
        <Path
          d="M286 244C286 217.49 307.49 196 334 196H666L762 292V676C762 702.51 740.51 724 714 724H334C307.49 724 286 702.51 286 676V244Z"
          fill={theme.roseSoft}
        />
        <Path d="M666 196V268C666 294.51 687.49 316 714 316H762L666 196Z" fill={theme.paper} />
        <Path
          d="M214 340C214 313.49 235.49 292 262 292H594L690 388V772C690 798.51 668.51 820 642 820H262C235.49 820 214 798.51 214 772V340Z"
          fill={theme.paper}
        />
        <Path d="M594 292V364C594 390.51 615.49 412 642 412H690L594 292Z" fill={theme.primary} />
        <Path
          d="M340 468V650C340 676.51 361.49 698 388 698H522"
          stroke={theme.primary}
          strokeWidth="64"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
