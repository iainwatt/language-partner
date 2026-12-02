// The recall round in an ordinary chat. RecallBox is the box above the
// conversation: words from earlier lessons or themes, each shown by what it
// means, which go as the learner uses them. RecallChooser is the screen the
// words are chosen on: every lesson and every theme, each a pill of the same
// kind with two things to do, take ten of its words or pick them by hand.
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, ChevronDown, ChevronLeft, ChevronUp, ListChecks, X } from "lucide-react-native";
import type { Conversation } from "../core/domain";
import { recallRoundSize, shuffled, wordsNotYetHad, type RecallWord } from "../core/recall";
import { Button, Field, Label, Sheet, c, fonts, s } from "./components";

export function RecallBox({ chat, canAdd, onAddMore, onChange, onDismiss }: {
  chat: Conversation;
  // Whether there is anything left to add words from.
  canAdd: boolean;
  onAddMore: () => void;
  onChange: (fields: { hidden?: boolean; shown?: boolean }) => void;
  onDismiss: () => void;
}) {
  const recall = chat.recall;
  if (!recall) return null;
  const left = recall.words.filter((word) => !recall.found.includes(word.phrase));
  const got = recall.words.filter((word) => recall.found.includes(word.phrase));
  // Kept small: a line of what there is to do, then the words close together,
  // several to a line, in a strip that scrolls if they run past a few lines.
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text style={[styles.count, { flex: 1 }]} numberOfLines={1}>
          {left.length ? `${left.length} to use` : "All used"}{got.length ? ` · ${got.length} remembered` : ""}
        </Text>
        {!recall.hidden && left.length > 0 && (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onChange({ shown: !recall.shown })}>
            <Text style={styles.link}>{recall.shown ? "Hide answers" : "Answers"}</Text>
          </Pressable>
        )}
        {left.length < recallRoundSize && canAdd && (
          <Pressable accessibilityRole="button" accessibilityLabel="Add more words" hitSlop={8} onPress={onAddMore}>
            <Text style={styles.link}>Add</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={recall.hidden ? "Show the words" : "Fold the words away"} hitSlop={8} onPress={() => onChange({ hidden: !recall.hidden })}>
          {recall.hidden ? <ChevronDown color={c.muted} size={18} /> : <ChevronUp color={c.muted} size={18} />}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss the words" hitSlop={8} onPress={onDismiss}>
          <X color={c.muted} size={17} />
        </Pressable>
      </View>
      {!recall.hidden && (left.length > 0 || got.length > 0) && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.words}>
          {left.map((word) => (
            <View key={word.phrase} style={styles.pill} accessible accessibilityLabel={recall.shown ? `${word.meaning}: ${word.phrase}` : word.meaning}>
              <Text style={styles.pillText}>{word.meaning}{recall.shown && <Text style={styles.pillPhrase}>{`  ${word.phrase}`}</Text>}</Text>
            </View>
          ))}
          {got.length > 0 && <Text selectable numberOfLines={2} style={styles.got}>{`✓ ${got.map((word) => word.phrase).join(" · ")}`}</Text>}
        </ScrollView>
      )}
    </View>
  );
}

// Something words can be taken from: a lesson (a video or a saved conversation) or a theme.
export type RecallChoice = { key: string; name: string; words: number };

export function RecallChooser({ chat, lessons, themes, wordsFor, onAdd, onClose }: {
  chat: Conversation;
  // Every lesson and every theme there are words in, each with how many.
  lessons: RecallChoice[];
  themes: RecallChoice[];
  // The words of a lesson or theme, by its key.
  wordsFor: (key: string) => RecallWord[];
  // Put these words in the round, taken from that lesson or theme.
  onAdd: (words: RecallWord[], from: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [picking, setPicking] = useState<RecallChoice | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const left = (chat.recall?.words ?? []).filter((word) => !chat.recall!.found.includes(word.phrase));
  const room = recallRoundSize - left.length;
  // Only the words this chat has not had yet can be taken.
  const fresh = (key: string) => wordsFor(key).filter((word) => wordsNotYetHad(chat, [word]) > 0);
  const matches = (choice: RecallChoice) => choice.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  const take = (words: RecallWord[], from: string) => { onAdd(words, from); onClose(); };

  const pill = (choice: RecallChoice, byChance: boolean) => {
    const there = fresh(choice.key).length;
    return (
      <View key={choice.key} style={[styles.choice, !there && { opacity: 0.45 }]}>
        <Text style={styles.choiceName}>{choice.name} <Text style={styles.choiceCount}>{choice.words}</Text></Text>
        {/* Ten of its words: a theme's by chance, a lesson's newest first. */}
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ten words from ${choice.name}`} disabled={!there || room <= 0} hitSlop={6}
          onPress={() => take(byChance ? shuffled(fresh(choice.key)) : fresh(choice.key), choice.key)}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
          <Text style={styles.actionText}>+10</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Choose words from ${choice.name}`} disabled={!there || room <= 0} hitSlop={6}
          onPress={() => { setPicked([]); setPicking(choice); }}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
          <ListChecks color={c.accentText} size={18} />
        </Pressable>
      </View>
    );
  };

  return (
    <Sheet title={picking ? "Choose words" : "Words to practise"} subtitle={picking ? picking.name : "Take ten from a lesson or a theme, or pick them yourself."} height="88%" onClose={onClose}>
      {picking ? (
        <>
          <Pressable accessibilityRole="button" onPress={() => setPicking(null)} style={styles.back} hitSlop={8}>
            <ChevronLeft color={c.accentText} size={18} />
            <Text style={styles.link}>All lessons and themes</Text>
          </Pressable>
          <Label muted>{`Tap the ones to practise, up to ${room}.`}</Label>
          <View style={{ marginTop: 8 }}>
            {fresh(picking.key).map((word) => {
              const on = picked.includes(word.phrase);
              const full = !on && picked.length >= room;
              return (
                <Pressable key={word.phrase} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: full }} disabled={full}
                  onPress={() => setPicked(on ? picked.filter((phrase) => phrase !== word.phrase) : [...picked, word.phrase])}
                  style={[styles.word, full && { opacity: 0.4 }]}>
                  <View style={[styles.tick, on && styles.tickOn]}>{on && <Check color={c.paper} size={14} />}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.wordPhrase}>{word.phrase}</Text>
                    <Text style={styles.wordMeaning}>{word.meaning}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={{ marginTop: 14 }}>
            <Button primary disabled={!picked.length} onPress={() => take(fresh(picking.key).filter((word) => picked.includes(word.phrase)), picking.key)}>
              {picked.length ? `Practise ${picked.length} ${picked.length === 1 ? "word" : "words"}` : "Practise these"}
            </Button>
          </View>
        </>
      ) : (
        <>
          <Field accessibilityLabel="Find a lesson or theme" placeholder="Find a lesson or theme…" value={search} onChangeText={setSearch}
            style={{ minHeight: 44, paddingVertical: 10, lineHeight: 22 }} />
          {room <= 0 && <Label muted style={{ marginTop: 8 }}>The box is full. Use some of its words, or dismiss it, to add more.</Label>}
          {lessons.some(matches) && (
            <>
              <Text style={[s.eyebrow, styles.section]}>Lessons</Text>
              <View style={styles.choices}>{lessons.filter(matches).map((choice) => pill(choice, false))}</View>
            </>
          )}
          {themes.some(matches) && (
            <>
              <Text style={[s.eyebrow, styles.section]}>Themes</Text>
              <View style={styles.choices}>{themes.filter(matches).map((choice) => pill(choice, true))}</View>
            </>
          )}
          {!lessons.some(matches) && !themes.some(matches) && (
            <Label muted style={{ marginTop: 14 }}>{search.trim() ? "Nothing by that name." : "Words you save in conversations and videos will be here to practise."}</Label>
          )}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 16, marginBottom: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper, gap: 6 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  count: { color: c.muted, fontFamily: fonts.sans, fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: "uppercase" },
  // About four lines of words: with the line above them, well inside the top third of the screen.
  scroll: { maxHeight: 118 },
  words: { flexDirection: "row", flexWrap: "wrap", gap: 5, alignItems: "center" },
  link: { color: c.accentText, fontFamily: fonts.sans, fontSize: 13 },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: c.bg },
  pillText: { color: c.ink, fontFamily: fonts.sans, fontSize: 13, lineHeight: 18 },
  pillPhrase: { color: c.accentText, fontFamily: fonts.serif, fontSize: 14 },
  got: { alignSelf: "stretch", color: c.muted, fontFamily: fonts.serif, fontSize: 13, lineHeight: 18 },
  section: { marginTop: 16, marginBottom: 8 },
  choices: { gap: 8 },
  // A lesson or a theme: its name, which may run to two lines, then the two things to do with it.
  choice: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: c.line, borderRadius: 20, paddingLeft: 14, paddingRight: 6, paddingVertical: 6, backgroundColor: c.bg },
  choiceName: { flex: 1, color: c.ink, fontFamily: fonts.sans, fontSize: 15, lineHeight: 20 },
  choiceCount: { color: c.muted, fontSize: 12 },
  action: { minWidth: 44, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line },
  actionText: { color: c.accentText, fontFamily: fonts.sans, fontSize: 14, fontWeight: "600" },
  back: { flexDirection: "row", alignItems: "center", gap: 2, marginBottom: 10 },
  word: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center" },
  tickOn: { backgroundColor: c.accent, borderColor: c.accent },
  wordPhrase: { color: c.ink, fontFamily: fonts.serif, fontSize: 17, lineHeight: 24 },
  wordMeaning: { color: c.muted, fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
});
