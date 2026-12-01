// The recall round in an ordinary chat: a box above the conversation with
// words from an earlier conversation, each shown by what it means. The learner
// talks, and each word they use goes. Before any are chosen the box offers
// where to take them from.
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, X } from "lucide-react-native";
import type { Conversation } from "../core/domain";
import { recallRoundSize, shuffled, wordsNotYetHad, type RecallWord } from "../core/recall";
import { Button, Label, Sheet, c, fonts, s } from "./components";

export function RecallBox({ chat, sources, wordsOf, themes = [], wordsOfTheme, onAdd, onChange, onDismiss }: {
  chat: Conversation;
  // Conversations to take words from, the most recently used first.
  sources: { id: string; title: string; words: number }[];
  wordsOf: (id: string) => RecallWord[];
  // Themes to take words from, those with the most words first, and a theme's words.
  themes?: { theme: string; words: number }[];
  wordsOfTheme?: (theme: string) => RecallWord[];
  // Put these words in the round, taken from that conversation.
  onAdd: (words: RecallWord[], from: string) => void;
  onChange: (fields: { hidden?: boolean; shown?: boolean }) => void;
  onDismiss: () => void;
}) {
  const recall = chat.recall;
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const left = (recall?.words ?? []).filter((word) => !recall!.found.includes(word.phrase));
  const got = (recall?.words ?? []).filter((word) => recall!.found.includes(word.phrase));
  const room = recallRoundSize - left.length;
  // Only conversations with words this chat has not had yet are worth offering.
  const offered = sources.filter((source) => wordsNotYetHad(chat, wordsOf(source.id)) > 0);
  // Themes with words this chat has not had yet.
  const offeredThemes = wordsOfTheme ? themes.filter((item) => wordsNotYetHad(chat, wordsOfTheme(item.theme)) > 0) : [];
  const pickFrom = (id: string) => { setPicked([]); setPicking(id); };
  const choices = picking ? wordsOf(picking).filter((word) => wordsNotYetHad(chat, [word]) > 0) : [];

  // Where to take words from: the most recent conversation in one tap, or one
  // of the last few by name, or a hand-picked few from any of them.
  const chooser = (offered.length > 0 || offeredThemes.length > 0) && (
    <View style={styles.chooser}>
      {offered.length > 0 && <>
      <Button small primary onPress={() => { onAdd(wordsOf(offered[0].id), offered[0].id); setAdding(false); }}>
        {recall ? "More recent words" : "Practise recent words"}
      </Button>
      <Label muted style={styles.or}>or add words from</Label>
      {offered.slice(0, 4).map((source) => (
        <View key={source.id} style={styles.source}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Add words from ${source.title}`} style={{ flex: 1 }}
            onPress={() => { onAdd(wordsOf(source.id), source.id); setAdding(false); }}>
            <Text numberOfLines={1} style={styles.sourceTitle}>{source.title}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Choose words from ${source.title}`} hitSlop={8} onPress={() => pickFrom(source.id)}>
            <Text style={styles.link}>Choose words</Text>
          </Pressable>
        </View>
      ))}
      </>}
      {/* Or by theme: ten of its words, taken by chance, from whichever conversations they were saved in. */}
      {offeredThemes.length > 0 && wordsOfTheme && (
        <>
          <Label muted style={styles.or}>{offered.length ? "or a theme" : "Practise a theme"}</Label>
          <View style={s.wrap}>
            {offeredThemes.map((item) => (
              <Pressable key={item.theme} accessibilityRole="button" accessibilityLabel={`Practise the theme ${item.theme}, ${item.words} words`}
                onPress={() => { onAdd(shuffled(wordsOfTheme(item.theme).filter((word) => wordsNotYetHad(chat, [word]) > 0)), `theme:${item.theme}`); setAdding(false); }}
                style={({ pressed }) => [styles.theme, pressed && { opacity: 0.6 }]}>
                <Text style={styles.themeText}>{item.theme} <Text style={styles.themeCount}>{item.words}</Text></Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );

  if (!recall && !offered.length && !offeredThemes.length) return null;
  return (
    <View style={styles.box}>
      {!recall ? chooser : (
        <>
          <View style={styles.head}>
            <Text style={[s.eyebrow, { flex: 1 }]}>
              {left.length ? `${left.length} to use` : "All used"}{got.length ? ` · ${got.length} remembered` : ""}
            </Text>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onChange({ hidden: !recall.hidden })}>
              <Text style={styles.link}>{recall.hidden ? "Show" : "Hide"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss the words" hitSlop={8} onPress={onDismiss}>
              <X color={c.muted} size={18} />
            </Pressable>
          </View>
          {!recall.hidden && (
            <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 8 }}>
              {left.length > 0 && (
                <View style={s.wrap}>
                  {left.map((word) => (
                    <View key={word.phrase} style={styles.pill} accessible accessibilityLabel={recall.shown ? `${word.meaning}: ${word.phrase}` : word.meaning}>
                      <Text style={styles.pillText}>{word.meaning}</Text>
                      {recall.shown && <Text style={styles.pillPhrase}>{word.phrase}</Text>}
                    </View>
                  ))}
                </View>
              )}
              {got.length > 0 && <Text selectable style={styles.got}>{`✓ ${got.map((word) => word.phrase).join(" · ")}`}</Text>}
              <View style={s.wrap}>
                {left.length > 0 && (
                  <Button small onPress={() => onChange({ shown: !recall.shown })}>{recall.shown ? "Hide them and try again" : "Show me the ones left"}</Button>
                )}
                {room > 0 && (offered.length > 0 || offeredThemes.length > 0) && <Button small onPress={() => setAdding(!adding)}>{adding ? "Not now" : "Add more"}</Button>}
              </View>
              {adding && room > 0 && chooser}
            </ScrollView>
          )}
        </>
      )}
      {!!picking && (
        <Sheet title="Choose words" subtitle={sources.find((source) => source.id === picking)?.title} height="76%" onClose={() => setPicking("")}>
          <Label muted>{`Tap the ones to practise, up to ${room}.`}</Label>
          <View style={{ marginTop: 8 }}>
            {choices.map((word) => {
              const on = picked.includes(word.phrase);
              const full = !on && picked.length >= room;
              return (
                <Pressable key={word.phrase} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: full }} disabled={full}
                  onPress={() => setPicked(on ? picked.filter((phrase) => phrase !== word.phrase) : [...picked, word.phrase])}
                  style={[styles.choice, full && { opacity: 0.4 }]}>
                  <View style={[styles.tick, on && styles.tickOn]}>{on && <Check color={c.paper} size={14} />}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choicePhrase}>{word.phrase}</Text>
                    <Text style={styles.choiceMeaning}>{word.meaning}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={{ marginTop: 14 }}>
            <Button primary disabled={!picked.length} onPress={() => {
              onAdd(choices.filter((word) => picked.includes(word.phrase)), picking);
              setPicking("");
              setAdding(false);
            }}>{picked.length ? `Practise ${picked.length} ${picked.length === 1 ? "word" : "words"}` : "Practise these"}</Button>
          </View>
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 20, marginBottom: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  scroll: { maxHeight: 230 },
  chooser: { gap: 6, alignItems: "flex-start" },
  or: { fontSize: 13, marginTop: 2 },
  source: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", gap: 12, paddingVertical: 5 },
  sourceTitle: { color: c.ink, fontFamily: fonts.serif, fontSize: 16, lineHeight: 22, textDecorationLine: "underline" },
  link: { color: c.accentText, fontFamily: fonts.sans, fontSize: 13 },
  theme: { borderWidth: 1, borderColor: c.line, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: c.bg },
  themeText: { color: c.ink, fontFamily: fonts.sans, fontSize: 14, lineHeight: 19 },
  themeCount: { color: c.muted, fontSize: 12 },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: c.bg },
  pillText: { color: c.ink, fontFamily: fonts.sans, fontSize: 15, lineHeight: 20 },
  pillPhrase: { color: c.accentText, fontFamily: fonts.serif, fontSize: 16, lineHeight: 22 },
  got: { color: c.muted, fontFamily: fonts.serif, fontSize: 15, lineHeight: 22 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center" },
  tickOn: { backgroundColor: c.accent, borderColor: c.accent },
  choicePhrase: { color: c.ink, fontFamily: fonts.serif, fontSize: 17, lineHeight: 24 },
  choiceMeaning: { color: c.muted, fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
});
