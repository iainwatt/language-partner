import React, { useRef, useState } from "react";
import { useWindowDimensions, type ViewProps } from "react-native";
import { requireNativeViewManager } from "expo-modules-core";
import { type Message } from "../core/domain";
import {
  phraseRange,
  type PhraseRange,
  type PhraseSelectionEvent,
} from "../core/selection";
import type { TextAccentRange } from "../core/grammarAccent";

export type SelectableMessageProps = {
  message: Message;
  enabled: boolean;
  compact?: boolean;
  // Smaller still: the reference a grammar drill opens with, where a line must not wrap.
  small?: boolean;
  accentRanges?: TextAccentRange[];
  // Colours for text on a dark background, as "#RRGGBB".
  textColor?: string;
  accentColor?: string;
  // Called as the learner starts and stops highlighting words.
  onSelecting?: (active: boolean) => void;
  // The words highlighted, each time the highlight changes; "" when it ends.
  onHighlight?: (text: string) => void;
  // A short tap on the text, with the position in the text of the character
  // tapped, or -1 where it missed the letters. A long press still starts a selection.
  onPress?: (index: number) => void;
  onSelect: (range: PhraseRange) => void;
};
type NativeProps = ViewProps & {
  text: string;
  selectionEnabled: boolean;
  fontScale: number;
  serif: boolean;
  accentRanges: string;
  textColor: string;
  accentColor: string;
  onSelecting: (event: { nativeEvent: { active: boolean; text?: string } }) => void;
  onTap: (event: { nativeEvent: { index?: number } }) => void;
  onSavePhrase: (event: { nativeEvent: PhraseSelectionEvent }) => void;
  onContentHeight: (event: { nativeEvent: { height: number } }) => void;
};
const NativeMessage = requireNativeViewManager<NativeProps>("PhraseSelection");

export function SelectableMessage({
  message,
  enabled,
  compact = false,
  small = false,
  accentRanges = [],
  textColor = "",
  accentColor = "",
  onSelecting,
  onHighlight,
  onPress,
  onSelect,
}: SelectableMessageProps) {
  const { fontScale } = useWindowDimensions();
  const typographyScale = fontScale * (small ? 0.8 : compact ? 0.9 : 1);
  const [height, setHeight] = useState(27 * typographyScale);
  // The native view reports every change of the highlight; whether one is in
  // progress is passed on only when that changes.
  const highlighting = useRef(false);
  return (
    <NativeMessage
      style={{ width: "100%", height }}
      text={message.text}
      selectionEnabled={enabled && message.final}
      fontScale={typographyScale}
      serif={message.role === "assistant"}
      accentRanges={JSON.stringify(accentRanges)}
      textColor={textColor}
      accentColor={accentColor}
      onSelecting={({ nativeEvent }) => {
        if (nativeEvent.active !== highlighting.current) {
          highlighting.current = nativeEvent.active;
          onSelecting?.(nativeEvent.active);
        }
        onHighlight?.(nativeEvent.active ? (nativeEvent.text ?? "").trim() : "");
      }}
      onTap={({ nativeEvent }) => onPress?.(typeof nativeEvent.index === "number" ? nativeEvent.index : -1)}
      onContentHeight={({ nativeEvent }) => {
        if (Number.isFinite(nativeEvent.height) && nativeEvent.height > 0)
          setHeight(Math.ceil(nativeEvent.height));
      }}
      onSavePhrase={({ nativeEvent }) => {
        if (!enabled) return;
        const range = phraseRange(message, nativeEvent);
        if (range) onSelect(range);
      }}
    />
  );
}
