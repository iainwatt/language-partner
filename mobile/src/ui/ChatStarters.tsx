// What a new chat suggests talking about: a friend's question, written with
// one of the learner's lessons or themes in mind, shown for a few seconds
// before the next takes its place. Tapping one starts the chat on it.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, Share, StyleSheet, Text, View } from "react-native";
import type { Conversation } from "../core/domain";
import { everySuggestion, suggestions, suggestionsAsText, type Starters, type StarterTopic, type Suggestion } from "../core/starters";
import { Button, Label, Sheet, c, fonts } from "./components";

// How long each suggestion stays. Five seconds was too quick to read and decide; ten dragged.
const shownFor = 7000;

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
  // Every question there is, to read through.
  const [listing, setListing] = useState(false);
  const all = listing ? everySuggestion(topics, starters, chat) : [];
  useEffect(() => {
    setAt(0);
    if (items.length < 2) return;
    const timer = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => {
        setAt((now) => (now + 1) % items.length);
        Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: true }).start();
      });
    }, shownFor);
    return () => clearInterval(timer);
  }, [items]);
  const item = items[at % Math.max(1, items.length)];
  if (!item) return null;
  return (
    <View style={{ alignSelf: "stretch", alignItems: "center" }}>
      <Animated.View style={[styles.wrap, { opacity: fade }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Talk about this: ${item.starter.native}`} accessibilityHint={`Adds ten words from ${item.name} and starts the conversation`}
          onPress={() => onPick(item)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.65 }]}>
          <Text style={styles.question}>{item.starter.native}</Text>
          <Text style={styles.source}>{item.name}</Text>
        </Pressable>
      </Animated.View>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setListing(true)} style={{ marginTop: 10 }}>
        <Label muted style={{ fontSize: 13, textDecorationLine: "underline" }}>See all suggestions</Label>
      </Pressable>
      {listing && (
        <Sheet title="Things to talk about" subtitle={`${all.length} suggestions, from your lessons and themes`} height="88%" onClose={() => setListing(false)}>
          {/* The whole list as text, to copy or send. */}
          <Button small onPress={() => void Share.share({ message: suggestionsAsText(all) }).catch(() => {})}>Share the list</Button>
          <View style={{ marginTop: 8 }}>
            {all.map((entry, index) => (
              <Pressable key={`${entry.key}-${index}`} accessibilityRole="button" onPress={() => { setListing(false); onPick(entry); }}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
                <Text style={styles.rowQuestion}>{entry.starter.native}</Text>
                <Text style={styles.rowTarget}>{entry.starter.target}</Text>
                <Text style={[styles.source, { textAlign: "left" }]}>{entry.name}</Text>
              </Pressable>
            ))}
          </View>
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch", marginTop: 26, minHeight: 104, justifyContent: "center" },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 18, backgroundColor: c.paper, paddingHorizontal: 18, paddingVertical: 14, gap: 6 },
  question: { color: c.ink, fontFamily: fonts.serif, fontSize: 19, lineHeight: 26, textAlign: "center" },
  row: { paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line, gap: 3 },
  rowQuestion: { color: c.ink, fontFamily: fonts.serif, fontSize: 17, lineHeight: 24 },
  rowTarget: { color: c.muted, fontFamily: fonts.serif, fontSize: 15, lineHeight: 21 },
  source: { color: c.muted, fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, textAlign: "center" },
});
