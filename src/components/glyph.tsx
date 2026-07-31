import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

type GlyphName =
  | 'bell'
  | 'calendar'
  | 'camera'
  | 'check'
  | 'chevron'
  | 'clock'
  | 'coach'
  | 'compose'
  | 'envelope'
  | 'heart'
  | 'home'
  | 'lock'
  | 'note'
  | 'pause'
  | 'people'
  | 'plus'
  | 'reflection'
  | 'search'
  | 'share'
  | 'spark'
  | 'todo';

export function Glyph({
  name,
  size = 22,
  color = 'currentColor',
  strokeWidth = 1.8,
}: {
  name: GlyphName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'bell' && (
        <>
          <Path d="M6 9a6 6 0 0112 0c0 7 3 7 3 8H3c0-1 3-1 3-8z" {...common} />
          <Path d="M10 20h4" {...common} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x="3" y="5" width="18" height="16" rx="3" {...common} />
          <Line x1="3" y1="10" x2="21" y2="10" {...common} />
          <Line x1="8" y1="3" x2="8" y2="7" {...common} />
          <Line x1="16" y1="3" x2="16" y2="7" {...common} />
        </>
      )}
      {name === 'camera' && (
        <>
          <Rect x="3" y="6" width="18" height="14" rx="3" {...common} />
          <Path d="M8 6l1.5-2h5L16 6" {...common} />
          <Circle cx="12" cy="13" r="3.5" {...common} />
        </>
      )}
      {name === 'check' && <Path d="M5 12.5l4.2 4.2L19 7" {...common} />}
      {name === 'chevron' && <Path d="M9 5l7 7-7 7" {...common} />}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="9" {...common} />
          <Path d="M12 7v5l3.5 2" {...common} />
        </>
      )}
      {name === 'coach' && (
        <>
          <Path d="M5 5.5A3.5 3.5 0 018.5 2h7A3.5 3.5 0 0119 5.5v7a3.5 3.5 0 01-3.5 3.5H11l-5 4v-4.5A3.5 3.5 0 015 12.5v-7z" {...common} />
          <Path d="M9 9h.01M12 9h.01M15 9h.01" {...common} />
        </>
      )}
      {name === 'compose' && (
        <>
          <Path d="M4 20l4.4-1 10-10-3.4-3.4-10 10L4 20z" {...common} />
          <Path d="M13.7 6.8l3.4 3.4" {...common} />
        </>
      )}
      {name === 'envelope' && (
        <>
          <Rect x="3" y="5" width="18" height="14" rx="3" {...common} />
          <Path d="M4 7l8 6 8-6" {...common} />
        </>
      )}
      {name === 'heart' && (
        <Path d="M12 20.5S4 16 4 9.8A4.3 4.3 0 0112 7a4.3 4.3 0 018 2.8c0 6.2-8 10.7-8 10.7z" {...common} />
      )}
      {name === 'home' && (
        <>
          <Path d="M3.5 11.5L12 4l8.5 7.5" {...common} />
          <Path d="M5.5 10v10h13V10M10 20v-6h4v6" {...common} />
        </>
      )}
      {name === 'lock' && (
        <>
          <Rect x="5" y="10" width="14" height="11" rx="3" {...common} />
          <Path d="M8 10V7a4 4 0 018 0v3" {...common} />
        </>
      )}
      {name === 'note' && (
        <>
          <Path d="M5 3h10l4 4v14H5z" {...common} />
          <Path d="M15 3v5h4M8 12h8M8 16h6" {...common} />
        </>
      )}
      {name === 'pause' && (
        <>
          <Circle cx="12" cy="12" r="9" {...common} />
          <Line x1="9.5" y1="8" x2="9.5" y2="16" {...common} />
          <Line x1="14.5" y1="8" x2="14.5" y2="16" {...common} />
        </>
      )}
      {name === 'people' && (
        <>
          <Circle cx="9" cy="8" r="3" {...common} />
          <Circle cx="17" cy="9" r="2.5" {...common} />
          <Path d="M3.5 20v-2a5.5 5.5 0 0111 0v2M14 14.5a4.5 4.5 0 016.5 4v1.5" {...common} />
        </>
      )}
      {name === 'plus' && (
        <>
          <Line x1="12" y1="4" x2="12" y2="20" {...common} />
          <Line x1="4" y1="12" x2="20" y2="12" {...common} />
        </>
      )}
      {name === 'reflection' && (
        <>
          <Path d="M12 21s-7-4.3-7-10a4 4 0 017-2.5A4 4 0 0119 11c0 5.7-7 10-7 10z" {...common} />
          <Path d="M12 8.5v8" {...common} />
        </>
      )}
      {name === 'share' && (
        <>
          <Path d="M12 16V4M8 8l4-4 4 4" {...common} />
          <Path d="M5 13v7h14v-7" {...common} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx="10.5" cy="10.5" r="6.5" {...common} />
          <Line x1="15.5" y1="15.5" x2="21" y2="21" {...common} />
        </>
      )}
      {name === 'spark' && (
        <>
          <Path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z" {...common} />
          <Path d="M18.5 15l.8 2.7L22 18.5l-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8.8-2.7z" {...common} />
        </>
      )}
      {name === 'todo' && (
        <>
          <Rect x="4" y="3" width="16" height="18" rx="3" {...common} />
          <Path d="M8 8l1.5 1.5L12 7M8 14l1.5 1.5L12 13M14 8h3M14 14h3" {...common} />
        </>
      )}
    </Svg>
  );
}
