// Android home screen widget (Jetpack Compose / Glance through Expo UI). Runs in the widget's own
// runtime: no hooks, nothing from outside the function. Only the components and modifiers that
// Android widgets support are used (Box, Column, Row, Image, Text; background, cornerRadius, size...).
import { Box, Column, Image, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  fillMaxWidth,
  openURL,
  paddingAll,
  size,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetProps } from '../lib/widget';
import { WIDGET_NAME, initialWidgetProps } from './config';

const FillWidget = (props: WidgetProps) => {
  'widget';
  const BLUE = '#0C4F49';
  const NAVY = '#1D1C1A';
  const SUB = '#6F6A62';
  const PHOTO_BG = '#E3DDD3';

  if (props.empty) {
    return (
      <Column modifiers={[fillMaxSize(), background(BLUE), cornerRadius(22), paddingAll(16), openURL('almostmine://add-item')]}>
        <Text color="#FFFFFF" style={{ fontSize: 30, fontWeight: 'bold' }}>
          +
        </Text>
        <Text color="#FFFFFF" maxLines={3} style={{ fontSize: 14, fontWeight: 'bold' }}>
          {props.line}
        </Text>
      </Column>
    );
  }

  return (
    <Row modifiers={[fillMaxSize(), background('#FAF8F4'), cornerRadius(26), paddingAll(10), openURL('almostmine://')]}>
      <Box contentAlignment="center" modifiers={[size(120, 120), background(PHOTO_BG), cornerRadius(16)]}>
        {props.imageUri ? (
          <Image source={{ uri: props.imageUri }} contentScale="crop" modifiers={[fillMaxSize(), cornerRadius(16)]} />
        ) : (
          <Text color={BLUE} style={{ fontSize: 44, fontWeight: 'bold' }}>
            {props.initial}
          </Text>
        )}
      </Box>
      <Column modifiers={[fillMaxWidth(), fillMaxHeight(), paddingAll(10)]}>
        <Text color={SUB} style={{ fontSize: 11, fontWeight: 'bold' }}>
          UP NEXT
        </Text>
        <Text color={NAVY} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>
          {props.name}
        </Text>
        <Text color={BLUE} style={{ fontSize: 30, fontWeight: 'bold' }}>
          {`${props.pct}%`}
        </Text>
        <Text color={SUB} maxLines={2} style={{ fontSize: 12 }}>
          {props.line}
        </Text>
      </Column>
    </Row>
  );
};

export default createWidget<WidgetProps>(WIDGET_NAME, FillWidget, initialWidgetProps);
