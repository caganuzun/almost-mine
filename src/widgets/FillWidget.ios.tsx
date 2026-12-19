// iOS home screen widget (SwiftUI through Expo UI). Runs in the widget's own runtime:
// no hooks, no imports at runtime, nothing from outside the function. Data comes in as props.
import { HStack, Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  background,
  clipped,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  resizable,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetProps } from '../lib/widget';
import { WIDGET_NAME, initialWidgetProps } from './config';

const FillWidget = (props: WidgetProps, env: WidgetEnvironment) => {
  'widget';
  const BLUE = '#1E3BD0';
  const NAVY = '#0B1430';
  const SUB = '#4F5A78';
  const PHOTO_BG = '#DADFE7';
  const FULL = 10000;
  const pctText = `${props.pct}%`;

  const photo = props.imageUri ? (
    <Image
      uiImage={props.imageUri}
      modifiers={[resizable(), aspectRatio({ contentMode: 'fill' }), frame({ maxWidth: FULL, maxHeight: FULL }), clipped()]}
    />
  ) : (
    <Text modifiers={[font({ size: 48, weight: 'heavy' }), foregroundStyle(BLUE)]}>{props.initial}</Text>
  );

  if (props.empty) {
    return (
      <VStack
        alignment="leading"
        modifiers={[containerBackground(BLUE, 'widget'), widgetURL('almostmine://add-item'), padding({ all: 16 })]}
      >
        <Text modifiers={[font({ size: 34, weight: 'heavy' }), foregroundStyle('#FFFFFF')]}>+</Text>
        <Spacer />
        <Text modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle('#FFFFFF'), lineLimit(3)]}>{props.line}</Text>
      </VStack>
    );
  }

  if (env.widgetFamily === 'systemMedium') {
    return (
      <HStack spacing={12} modifiers={[containerBackground('#FFFFFF', 'widget'), widgetURL('almostmine://'), padding({ all: 14 })]}>
        <ZStack modifiers={[frame({ width: 124, height: 124 }), background(PHOTO_BG), cornerRadius(18), clipped()]}>
          {photo}
        </ZStack>
        <VStack alignment="leading" spacing={4} modifiers={[frame({ maxWidth: FULL, alignment: 'leading' })]}>
          <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(SUB)]}>UP NEXT</Text>
          <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(NAVY), lineLimit(1)]}>{props.name}</Text>
          <Text modifiers={[font({ size: 34, weight: 'heavy' }), foregroundStyle(BLUE), minimumScaleFactor(0.6)]}>{pctText}</Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(SUB), lineLimit(2)]}>{props.line}</Text>
        </VStack>
      </HStack>
    );
  }

  // systemSmall: the photo fills the widget, a white tile shows how much is yours.
  return (
    <ZStack alignment="bottomLeading" modifiers={[containerBackground(PHOTO_BG, 'widget'), widgetURL('almostmine://')]}>
      <ZStack modifiers={[frame({ maxWidth: FULL, maxHeight: FULL }), clipped()]}>{photo}</ZStack>
      <VStack
        alignment="leading"
        spacing={0}
        modifiers={[padding({ horizontal: 10, vertical: 6 }), background('#FFFFFF'), cornerRadius(14), padding({ all: 10 })]}
      >
        <Text modifiers={[font({ size: 22, weight: 'heavy' }), foregroundStyle(BLUE)]}>{pctText}</Text>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(NAVY), lineLimit(1)]}>{props.name}</Text>
      </VStack>
    </ZStack>
  );
};

export default createWidget<WidgetProps>(WIDGET_NAME, FillWidget, initialWidgetProps);
