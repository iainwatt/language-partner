// What a new chat suggests talking about: a friend's question, written with
// one of the learner's lessons or themes in mind, shown for a few seconds
// before the next takes its place. Tapping one starts the chat on it.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import type { Conversation } from "../core/domain";
import { suggestions, type Starters, type StarterTopic, type Suggestion } from "../core/starters";
import { c, fonts } from "./components";

// How long each suggestion stays.
const shownFor = 5000;

export function ChatStarters({ chat, topics, starters, onPick }: {
  chat: Conversation;
  topics: StarterTopic[];
  starters: Starters;
  onPick: (suggestion: Suggestion) => void;
}) {
  // The order is settled once for a chat, and again only when more have been written.
  const written = Object.keys(starters).length;
  const items = useMemo(() => suggestions(topics, starters, chat), [chat.id, written, topics.length]);
  const [at, setAt] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    setAt(0);
    if (items.length < 2) return;
    const timer = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setAt((now) => (now + 1) % items.length);
        Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }).start();
      });
    }, shownFor);
    return () => clearInterval(timer);
  }, [items]);
  const item = items[at % Math.max(1, items.length)];
  if (!item) return null;
  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Talk about this: ${item.starter.native}`} accessibilityHint={`Adds ten words from ${item.name} and starts the conversation`}
        onPress={() => onPick(item)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.65 }]}>
        <Text style={styles.question}>{item.starter.native}</Text>
        <Text style={styles.source}>{item.name}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch", marginTop: 26, minHeight: 104, justifyContent: "center" },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 18, backgroundColor: c.paper, paddingHorizontal: 18, paddingVertical: 14, gap: 6 },
  question: { color: c.ink, fontFamily: fonts.serif, fontSize: 19, lineHeight: 26, textAlign: "center" },
  source: { color: c.muted, fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, textAlign: "center" },
});
