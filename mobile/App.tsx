import { googleSignInConfigured, signInWithGoogle } from "./src/services/googleSignIn";
import { FeedbackSheet } from "./src/ui/FeedbackSheet";
import { managedSettings } from "./src/core/managedAi";
import { makeRoleplayConversation, type RoleplayScenario } from "./src/core/roleplay";
import { RoleplayScreen, RoleplayBrief } from "./src/ui/RoleplayScreen";
import { GrammarPracticeCard } from "./src/ui/GrammarReminderSheet";
import { languageView, startLanguageConversation } from "./src/core/conversations";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowUp,
  BookOpen,
  Check,
  BookmarkPlus,
  Languages,
  Leaf,
  MessagesSquare,
  Mic,
  Pause,
  RotateCcw,
  Search,
  Settings2,
  Square,
  Trash2,
  Play,
  Volume2,
  X,
} from "lucide-react-native";
import {
  duplicateKey,
  id,
  languageName,
  languages,
  localDay,
  linkEntry,
  makeConversation,
  markReviewed,
  unreviewed,
  translatesReplies,
  review,
  saveEntry,
  type Entry,
  type Conversation,
  type DictionaryInput,
  type Grade,
  type Message,
  type Snapshot,
  type SavedConversation,
} from "./src/core/domain";
import {
  bundledGrammarTopics,
  withBundledDrills,
  makeGrammarConversation,
  type GrammarTopic,
} from "./src/core/grammar";
import { addTalkTime, assignEarlierTalkTime } from "./src/core/stats";
import { spokenInTarget, spokenMessage } from "./src/core/speechText";
import { untagged, wordTypesIn, type Tag } from "./src/core/tags";
import { writingSystem } from "./src/core/domain";
import { grammarAccentRanges } from "./src/core/grammarAccent";
import { drillLow, wordsForDrill, type DrillItem } from "./src/core/drills";
import { shuffled, withoutRecall, withWordsToRecall } from "./src/core/recall";
import { RecallBox, RecallChooser } from "./src/ui/RecallBox";
import { ChatStarters } from "./src/ui/ChatStarters";
import { recallTopics, starterBatch, starterRequest, topicsWithoutStarters, withStarters, wordsForKey, type Suggestion } from "./src/core/starters";
import { knownThemes, themeCounts, themeJobs, themeName, withoutThemes, withThemes } from "./src/core/themes";
import { audio } from "./src/services/nativeAudio";
import {
  reply,
  replyWithCorrections,
  recalledPhrases,
  findThemes,
  writeStarters,
  drillItems,
  summarizeConversation,
  translate,
  reviewPhrase,
  tagWords,
  conversationOutline,
  conversationScript,
  scriptMeanings,
  scriptRests,
  partnerHints,
  videoQuestions,
} from "./src/services/api";
import { AuthProvider, useAuth, signOut } from "./src/services/auth";
import { emulatorHost } from "./src/services/firebase";
import { AuthScreen } from "./src/ui/AuthScreen";
import { useWorkspace } from "./src/services/workspace";
import { Button, c, Field, fonts, Label, s, Sheet } from "./src/ui/components";
import { SelectionSheet } from "./src/ui/SelectionSheet";
import { SelectableMessage } from "./src/ui/SelectableMessage";
import type { PhraseRange } from "./src/core/selection";
import { TranslateSheet } from "./src/ui/TranslateSheet";
import { IssueSheet, IssuesScreen } from "./src/ui/IssuesScreen";
import { useIssues } from "./src/services/issues";
import { editIssue, issuesFor, newIssue, type Issue } from "./src/core/issues";
import { paragraphs, replaceParagraph, scriptText } from "./src/core/script";
import { defaultReadingSpeed, meaningKey, restKey } from "./src/core/practice";
import { PracticeScreen } from "./src/ui/PracticeScreen";
import { VideoScreen, VideosScreen } from "./src/ui/VideoScreen";
import { removeVideo, useAdmin, useVideos } from "./src/services/videos";
import { inVideoOrder, inVideoText, addedToday, allCoachQuestionsOf, askedNumbers, coachHints, coachQuestionsOf, questionProgress, questionsDone, moreToRecall, recallLeft, recallWords, withMoreToRecall, sessionOf, withNextSession, lineWith, readHint, withHintSaved, withQuestionAsked, linksPerDay, linkVideoEntries, makeVideoConversation, savedFromLink, videoContext, videoContextId, youtubeId, type Video } from "./src/core/videos";
import { RecordScreen } from "./src/ui/RecordScreen";
import { ReadingScreen, type ReadingSource } from "./src/ui/ReadingScreen";
import { saveReading, useReadings } from "./src/services/readings";
import { removeMyVideo, requestTranscript, saveMyVideo, useMyVideos, videoDetails } from "./src/services/myVideos";
import { NavigationDrawer } from "./src/ui/NavigationDrawer";
import {
  conversationTitle,
  recentConversations,
} from "./src/core/conversations";
import {
  byRecentUse,
  contextId,
  contextEntries,
  draftConversationContext,
  makePracticeConversation,
  practiceContext,
  saveConversationContext,
} from "./src/core/practiceContext";
import { SavedConversationSheet } from "./src/ui/SavedConversationSheet";
import { PracticeIntroduction } from "./src/ui/PracticeIntroduction";
import { EntryExample } from "./src/ui/EntryExample";
import { SavedDataNotice } from "./src/ui/SavedDataNotice";
import { ConversationLexiconSheet } from "./src/ui/ConversationLexiconSheet";
import { GrammarReminderSheet } from "./src/ui/GrammarReminderSheet";
import { GrammarScreen } from "./src/ui/GrammarScreen";
import { LevelCard, PracticeOverview, TalkTimeOverview } from "./src/ui/TalkTimeOverview";
import { logActivity, useActivity } from "./src/services/activity";
import { useDays } from "./src/services/days";
import { TodayScreen } from "./src/ui/TodayScreen";
import { badges as allBadges, conversationDays, dayOf, shadowingByDay, shadowingDays, streak } from "./src/core/streaks";
import { practiceTotals } from "./src/core/activity";
import { watchGrammarTopics } from "./src/services/grammar";
import { usePartnerUsage } from "./src/services/usePartnerUsage";
import { DisplayText, DisplayTypography } from "./src/ui/DisplayText";
import { AppHeader } from "./src/ui/AppHeader";
import { DictionaryEntryCard } from "./src/ui/DictionaryEntryCard";
import { SettingsScreen } from "./src/ui/SettingsScreen";
import { SettingsPage, SettingsSection } from "./src/ui/SettingsPage";
import { PaywallScreen } from "./src/ui/PaywallScreen";
import { useConversationAccess } from "./src/services/useConversationAccess";
import { inactiveAccess } from "./src/core/conversationAccess";
import { isPaywallError } from "./src/services/conversationAccess";

type Tab =
  | "home"
  | "chat"
  | "dictionary"
  | "practice"
  | "conversations"
  | "grammar"
  | "roleplay"
  | "issues"
  | "videos"
  | "stats";
type Panel =
  | "translate"
  | "feedback"
  | "lexicon"
  | "grammarReminder"
  | "settings"
  | "account"
  | "conversation"
  | null;
const TALK_TIME_SAVE_INTERVAL_MS = 30000;
export default function App() {
  return (
    <SafeAreaProvider>
      <DisplayTypography>
        <AuthProvider>
          <AccountGate />
        </AuthProvider>
      </DisplayTypography>
    </SafeAreaProvider>
  );
}
function AccountGate() {
  const { user, guest, loading } = useAuth();
  if (loading)
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color={c.accent} />
        <Label>Restoring your account…</Label>
      </SafeAreaView>
    );
  if ((user && !user.emailVerified) || (!user && !guest)) return <AuthScreen />;
  return <LanguagePartner key={user?.uid ?? "guest"} />;
}
function LanguagePartner() {
  const [notice, setNotice] = useState("");
  const report = useCallback((message: string) => setNotice(message), []);
  const {
    data: workspaceData,
    mutate,
    dictionaryReady,
    dictionaryConnected,
    contextsReady,
    savedDataConnected,
  } = useWorkspace(report);
  // Screens only see the language being practised; mutate still receives everything.
  const data = useMemo(() => workspaceData && languageView(workspaceData), [workspaceData]);
  const { user: account, setGuest } = useAuth();
  const issues = useIssues(account?.uid, report);
  const readings = useReadings(account?.uid, report);
  const activity = useActivity(account?.uid, report);
  const days = useDays(account?.uid, report);
  // The video discussions whose questions are being written just now.
  // The discussions whose questions are being written.
  const preparing = useRef(new Set<string>());
  // The words being highlighted in a message, and what they mean once that is known.
  const [highlight, setHighlight] = useState<{ text: string; meaning?: string } | null>(null);
  const highlightAsked = useRef("");
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightMeanings = useRef(new Map<string, string>());
  const [liveReading, setLiveReading] = useState<ReadingSource | null>(null);
  const [watching, setWatching] = useState<Video | null>(null);
  const [restartingVideo, setRestartingVideo] = useState(false);
  const [renewingQuestions, setRenewingQuestions] = useState(false);
  const videoPhrases = useMemo(
    () => (watching && data ? data.entries.filter((entry) => entry.target === watching.language).map((entry) => entry.phrase) : []),
    [watching, data],
  );
  // What each of those phrases means, for showing when one is tapped in a transcript.
  const videoMeanings = useMemo(
    () => (watching && data
      ? Object.fromEntries(data.entries.filter((entry) => entry.target === watching.language).map((entry) => [meaningKey(entry.phrase), entry.meaning]))
      : {}),
    [watching, data],
  );
  const [scriptBusy, setScriptBusy] = useState<{ id: string; step: "outline" | "script" } | null>(null);
  // The script being practised full screen, or recorded with the camera.
  const [rehearsal, setRehearsal] = useState<{ script: string; record: boolean; contextId?: string } | null>(null);
  // Meanings found during this session, in case saving them with the script fails.
  const [foundMeanings, setFoundMeanings] = useState<Record<string, string>>({});
  // What the saved words in the script being rehearsed mean: the learner's own
  // dictionary first, then meanings worked out for the forms the script uses.
  const rehearsalMeanings = useMemo(() => {
    if ((!rehearsal && !liveReading) || !data) return {};
    const contextId = rehearsal?.contextId ?? (liveReading?.kind === "lesson" ? liveReading.id : undefined);
    const context = data.savedConversations.find((item) => item.id === contextId);
    return {
      ...foundMeanings,
      ...Object.fromEntries((context?.scriptMeanings ?? []).map((item) => [meaningKey(item.text), item.meaning])),
      ...Object.fromEntries(data.entries.map((entry) => [meaningKey(entry.phrase), entry.meaning])),
    };
  }, [rehearsal, liveReading, data, foundMeanings]);
  const [bulkReview, setBulkReview] = useState<{ done: number; found: number; total: number } | null>(null);
  const stopBulkReview = useRef(false);
  // Tagging the words already in the dictionary, and the kind of word the list is narrowed to.
  const [bulkTagging, setBulkTagging] = useState<{ done: number; total: number } | null>(null);
  const stopBulkTagging = useRef(false);
  const [tagFilter, setTagFilter] = useState<Tag | "">("");
  // The dictionary by theme: which of its two views is showing, the theme the
  // words are narrowed to, a theme being typed in, and how far a run has got.
  const [dictionaryView, setDictionaryView] = useState<"words" | "themes">("words");
  const [themeFilter, setThemeFilter] = useState("");
  const [newTheme, setNewTheme] = useState("");
  const [theming, setTheming] = useState<{ done: number; total: number } | null>(null);
  const themingNow = useRef(false);
  // The screen for choosing words to practise in a chat, and whether starters are being written.
  const [choosingWords, setChoosingWords] = useState(false);
  const writingStarters = useRef(false);
  const themedOnOpen = useRef(false);
  const latestSaved = useRef<SavedConversation[]>([]);
  latestSaved.current = data?.savedConversations ?? [];
  const [issueSheet, setIssueSheet] = useState<Issue | "new" | null>(null);
  // The app opens on Today: the streaks, and what to do next to keep them.
  const [tab, setTab] = useState<Tab>("home");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [languageChoice, setLanguageChoice] = useState({ native: "en-US", target: "ru-RU" });
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallDismissed, setPaywallDismissed] = useState(false);
  const [composer, setComposer] = useState("");
  const [feedbackDraft, setFeedbackDraft] = useState("");
  const [feedbackLanguage, setFeedbackLanguage] = useState("en-US");
  const composerRef = useRef("");
  const [selection, setSelection] = useState<{
    message: Message;
    range: PhraseRange;
  } | null>(null);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [contextSheet, setContextSheet] = useState<SavedConversation | null>(
    null,
  );
  const [reviewContextId, setReviewContextId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [audioState, setAudioState] = useState(audio.state);
  const [search, setSearch] = useState("");
  const [reveal, setReveal] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [day, setDay] = useState(localDay());
  const [grammarTopics, setGrammarTopics] = useState<GrammarTopic[]>([]);
  const [grammarReady, setGrammarReady] = useState(false);
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );
  const [unsavedTalkMs, setUnsavedTalkMs] = useState(0);
  const transcript = useRef<ScrollView>(null);
  const preserveTranscriptPosition = useRef(false);
  const talkStartedAt = useRef<number | null>(null);
  const pendingTalkMs = useRef(0);
  const spoke = useRef(false);
  const [deleteId, setDeleteId] = useState("");
  const hasConversation = !!data?.conversations.find((chat) => chat.id === data.activeConversationId)?.messages.length;
  const practising = !!account && data?.settings.mode === "api" && hasConversation &&
    tab === "chat" && appActive && !paywallOpen && !drawerOpen && !selection && !editingEntry && !contextSheet &&
    (panel === null || panel === "translate" || panel === "lexicon" || panel === "grammarReminder");
  const trial = useConversationAccess(account?.uid, practising);
  usePartnerUsage(data, mutate, practising && !trial.blocked ? data!.settings.provider : null, false, account?.uid);
  // Words with no themes yet are put into them when the dictionary is opened,
  // once each time it is opened, without being asked.
  useEffect(() => {
    if (tab !== "dictionary") { themedOnOpen.current = false; return; }
    if (!data || !dictionaryReady || themedOnOpen.current || data.settings.mode !== "api" || !account) return;
    themedOnOpen.current = true;
    if (withoutThemes(data.entries).length) void runThemes();
  }, [tab, dictionaryReady, !!data, !!account]);
  // The questions a new chat suggests are written ahead, for any lesson or
  // theme that has none yet, whenever a new chat is on screen.
  const blankChat = data?.conversations.find((chat) => chat.id === data.activeConversationId);
  const onBlankChat = tab === "chat" && !!blankChat && !blankChat.messages.length && !blankChat.practiceOf && !blankChat.grammar && !blankChat.roleplay && !blankChat.video;
  useEffect(() => {
    if (onBlankChat && data && dictionaryReady && account && data.settings.mode === "api") void prepareStarters(blankChat!);
  }, [onBlankChat, dictionaryReady, !!account, data?.entries.length]);
  function openPaywall() {
    Keyboard.dismiss();
    void audio.pause();
    setPanel(null); setSelection(null); setEditingEntry(null); setContextSheet(null); setDrawerOpen(false);
    setNotice(""); setPaywallOpen(true);
  }
  useEffect(() => {
    if (!trial.blocked) { setPaywallDismissed(false); return; }
    if (!paywallDismissed && !paywallOpen && !busy && appActive && tab === "chat") openPaywall();
  }, [trial.blocked, paywallDismissed, paywallOpen, busy, appActive, tab]);
  function recordTalkTime(now = Date.now()) {
    if (talkStartedAt.current === null) return;
    const elapsed = now - talkStartedAt.current;
    talkStartedAt.current = now;
    if (elapsed <= 0) return;
    pendingTalkMs.current += elapsed;
    setUnsavedTalkMs(pendingTalkMs.current);
  }
  function flushTalkTime() {
    recordTalkTime();
    const elapsed = Math.floor(pendingTalkMs.current);
    if (!data || elapsed <= 0) return Promise.resolve();
    pendingTalkMs.current -= elapsed;
    setUnsavedTalkMs(pendingTalkMs.current);
    const language = data.conversations.find((chat) => chat.id === data.activeConversationId)?.target;
    return mutate((previous) => ({
      ...previous,
      stats: {
        ...addTalkTime(previous.stats, localDay(), elapsed, language),
      },
    })).catch((error) => {
      pendingTalkMs.current += elapsed;
      setUnsavedTalkMs(pendingTalkMs.current);
      report(`Could not save talk time: ${error.message ?? String(error)}`);
    });
  }
  useEffect(() => {
    if (!data) return;
    const next = managedSettings(data.settings, !!account);
    if (next.mode !== data.settings.mode || next.provider !== data.settings.provider || next.model !== data.settings.model)
      void mutate((previous) => ({ ...previous, settings: managedSettings(previous.settings, !!account) })).catch((error) => report(error.message ?? String(error)));
  }, [account?.uid, data?.settings.mode, data?.settings.provider, data?.settings.model, mutate, report]);
  useEffect(
    () =>
      audio.subscribe(() => {
        setAudioState(audio.state);
        if (audio.error) report(audio.error);
      }),
    [],
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      setDay(localDay());
      setAppActive(state === "active");
      if (state !== "active") void audio.stop();
    });
    const timer = setInterval(() => setDay(localDay()), 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
      void audio.stop();
    };
  }, []);
  useEffect(() => {
    const tracking = !!data && tab === "chat" && appActive;
    if (tracking) {
      if (talkStartedAt.current === null) talkStartedAt.current = Date.now();
      return;
    }
    if (talkStartedAt.current !== null) {
      void flushTalkTime();
      talkStartedAt.current = null;
    }
  }, [data, tab, appActive]);
  const grammarLanguage =
    data?.conversations.find(
      (item) => item.id === data.activeConversationId,
    )?.target ??
    data?.settings.target ??
    "ru-RU";
  const videos = useVideos(account?.uid, grammarLanguage, report);
  const admin = useAdmin(account?.uid);
  const ownVideos = useMyVideos(account?.uid, grammarLanguage, report);
  // A saved video whose transcript has since been added to the library uses that one.
  const myVideos = useMemo(() => ownVideos.map((video) => {
    const library = video.lines.length ? undefined : videos.videos.find((item) => item.youtubeId === video.youtubeId);
    return library?.lines.length ? { ...video, lines: library.lines, status: "ready" as const } : video;
  }), [ownVideos, videos.videos]);
  const allVideos = useMemo(() => [...myVideos, ...videos.videos.filter((item) => !myVideos.some((mine) => mine.youtubeId === item.youtubeId))], [myVideos, videos.videos]);
  // The video on screen, as it is now: its transcript can arrive while it plays.
  const watchingNow = watching && (allVideos.find((item) => item.youtubeId === watching.youtubeId) ?? watching);
  useEffect(() => {
    const fallback = bundledGrammarTopics(grammarLanguage);
    setGrammarTopics(fallback);
    if (!account) {
      setGrammarReady(true);
      return;
    }
    // Bundled starter lessons keep this screen useful while Firestore connects.
    setGrammarReady(true);
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = watchGrammarTopics(
        grammarLanguage,
        (topics, connected) => {
          if (!connected) return;
          setGrammarTopics(topics.length ? withBundledDrills(topics, fallback) : fallback);
          setGrammarReady(true);
        },
        () => {
          setGrammarTopics(fallback);
          setGrammarReady(true);
          // The bundled curriculum is complete. A transient or stale cloud
          // curriculum error must not appear as a chat-composer warning.
        },
      );
    } catch {
      setGrammarReady(true);
    }
    return () => unsubscribe?.();
  }, [account, grammarLanguage, report]);
  useEffect(() => {
    if (!data) return;
    const timer = setInterval(() => {
      if (tab === "chat" && appActive) void flushTalkTime();
    }, TALK_TIME_SAVE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [data, tab, appActive]);
  const draft = (text: string) => {
    composerRef.current = text;
    setComposer(text);
  };
  async function safely(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      if (success) report(success);
    } catch (e: any) {
      if (isPaywallError(e)) openPaywall();
      else report(e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <SafeAreaView style={styles.loading}>
        <Leaf color={c.accent} size={38} />
        <Text style={s.title}>Language Partner</Text>
        {notice ? (
          <Label>{notice}</Label>
        ) : (
          <ActivityIndicator color={c.accent} />
        )}
      </SafeAreaView>
    );
  const conversation =
    data.conversations.find((x) => x.id === data.activeConversationId) ??
    data.conversations[0];
  const settings = {
    ...managedSettings(data.settings, !!account),
    native: conversation.native,
    target: conversation.target,
  };
  const activeContext = data.savedConversations.find(
    (context) => context.id === contextId(conversation),
  );
  const reviewEntries = reviewContextId
    ? contextEntries(data.entries, reviewContextId)
    : data.entries;
  const due = reviewEntries
    .filter((e) => e.due <= day)
    .sort(
      (a, b) =>
        a.due.localeCompare(b.due) || a.createdAt.localeCompare(b.createdAt),
    );
  const upcoming = reviewEntries.filter((e) => e.due > day);
  const practice = preview
    ? reviewEntries[previewIndex % Math.max(1, reviewEntries.length)]
    : due[0];
  // A change to the conversation on screen.
  function updateChat(change: (item: Conversation) => Conversation) {
    return mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id ? change(item) : item)) })).catch((error) => report(error.message));
  }
  // What highlighted words mean is looked up as soon as the highlight settles,
  // and shown above the reply box. The same words are not asked about twice.
  // The line goes with the highlight. It is also put away when a message is
  // sent, another screen is opened or it is tapped, so that it can never be
  // left behind by a highlight whose end was not reported.
  function clearHighlight() {
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = null;
    highlightAsked.current = "";
    setHighlight(null);
  }
  function lookUpHighlight(text: string, message: Message) {
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = null;
    if (!text || text.length > 300) { highlightAsked.current = ""; setHighlight(null); return; }
    if (text === highlightAsked.current) return;
    highlightAsked.current = text;
    const known = highlightMeanings.current.get(text);
    setHighlight({ text, ...(known ? { meaning: known } : {}) });
    if (known || settings.mode !== "api") return;
    highlightTimer.current = setTimeout(() => {
      void translate(text, conversation.target, conversation.native, [message], settings)
        .then((meaning) => {
          if (!meaning?.trim()) return;
          highlightMeanings.current.set(text, meaning.trim());
          if (highlightAsked.current === text) setHighlight({ text, meaning: meaning.trim() });
        })
        .catch(() => {});
    }, 350);
  }
  async function close() {
    setPanel(null);
    setSelection(null);
    await audio.closeTranslator();
  }
  // The words of a saved conversation as they are listed: those of a "Watch
  // and repeat" video in the order they come in its text, whenever they were saved.
  function lessonWords(id: string) {
    return inVideoOrder(contextEntries(data!.entries, id), allVideos.find((item) => videoContextId(item.youtubeId) === id));
  }
  async function save(input: DictionaryInput) {
    let repeated = false;
    // A word saved while talking about a video belongs with the video's lesson
    // only if it is in the video's text. One that is not (the partner's own
    // wording, say) goes to the dictionary on its own, attached to no lesson.
    const video = conversation.video && allVideos.find((item) => item.youtubeId === conversation.video!.youtubeId);
    if (video && !inVideoText(input, video)) {
      await mutate((previous) => {
        const result = saveEntry(previous.entries, input);
        repeated = result.duplicate;
        return { ...previous, entries: result.entries };
      });
      report(repeated ? "Already in your dictionary." : "Saved to your dictionary. It is not in the video's text, so it is not listed with this lesson.");
      if (!repeated) tagSaved(input);
      // Not the video's wording, so it is checked for natural wording like any other saved phrase.
      if (!repeated && input.target === conversation.target)
        void reviewPhrase(input, settings)
          .then((suggestion) => mutate((previous) => {
            const saved = previous.entries.find((entry) => entry.phrase === input.phrase && entry.target === input.target && !entry.reviewed);
            return saved ? { ...previous, entries: markReviewed(previous.entries, saved.id, suggestion) } : previous;
          }))
          .catch(() => {});
      return;
    }
    await mutate((previous) => {
      const result = saveEntry(previous.entries, {
        ...input,
        conversationId: contextId(conversation),
      });
      repeated = result.duplicate;
      return {
        ...previous,
        entries: result.entries,
        savedConversations: previous.savedConversations.some(
          (context) => context.id === contextId(conversation),
        )
          ? previous.savedConversations
          : [
              saveConversationContext(conversation),
              ...previous.savedConversations,
            ],
      };
    });
    report(
      repeated
        ? "Phrase linked to this conversation."
        : "Saved to your dictionary and this conversation.",
    );
    // Quietly check a new phrase is what a native speaker would say. A better
    // version waits on its card; a failed check is simply no suggestion.
    if (!repeated) tagSaved(input);
    // Not in a video's discussion: its words are the video's, and those are never reviewed.
    if (!repeated && input.target === conversation.target && !conversation.video)
      void reviewPhrase(input, settings)
        .then((suggestion) => mutate((previous) => {
          const saved = previous.entries.find((entry) => entry.phrase === input.phrase && entry.target === input.target && !entry.reviewed);
          return saved ? { ...previous, entries: markReviewed(previous.entries, saved.id, suggestion) } : previous;
        }))
        .catch(() => {});
  }
  // The forms a script uses for saved words often differ from the dictionary's,
  // so their meanings are worked out once and kept with the script.
  async function findMeanings(script: string, contextId: string, missing: { text: string; sentence: string }[]) {
    try {
      const context = latestSaved.current.find((item) => item.id === contextId);
      const found = await scriptMeanings(scriptText(script), missing.map((item) => item.text),
        { ...settings, ...(context ? { native: context.native, target: context.target } : {}) });
      if (!found.length) return;
      setFoundMeanings((previous) => ({ ...previous, ...Object.fromEntries(found.map((item) => [meaningKey(item.text), item.meaning])) }));
      await mutate((previous) => ({
        ...previous,
        savedConversations: previous.savedConversations.map((item) => {
          if (item.id !== contextId) return item;
          const kept = (item.scriptMeanings ?? []).filter((old) => !found.some((fresh) => meaningKey(fresh.text) === meaningKey(old.text)));
          return { ...item, scriptMeanings: [...kept, ...found].slice(-200) };
        }),
      }));
    } catch (error: any) {
      report(error.message ?? "The meanings could not be prepared.");
    }
  }
  // The ends of sentences in the learner's own language, for the prompter's
  // "openers, rest in English" level. Kept for this session only.
  async function findRests(missing: { start: string; rest: string }[], native: string, target: string) {
    try {
      const found = await scriptRests(missing, { ...settings, native, target });
      setFoundMeanings((previous) => ({ ...previous, ...Object.fromEntries(found.map((item) => [restKey(item.rest), item.meaning])) }));
    } catch (error: any) {
      report(error.message ?? "The sentences could not be translated.");
    }
  }
  // Said when practice was done but could not be written to the learner's stats.
  const notLogged = (what: string) => (error: any) =>
    report(`Your ${what} could not be added to your stats: ${error?.message ?? "the save failed"}`);
  // A video is kept like a saved conversation once anything is saved from it or said about it.
  const withVideoContext = (previous: typeof workspaceData & {}, video: Video) =>
    previous.savedConversations.some((context) => context.id === videoContextId(video.youtubeId))
      ? previous.savedConversations
      : [videoContext(video, previous.settings.native), ...previous.savedConversations];
  // A phrase taken from a video's subtitles joins that video's words, which
  // are the lexicon of its discussion.
  async function saveFromVideo(input: DictionaryInput, video: Video) {
    let repeated = false;
    await mutate((previous) => {
      const result = saveEntry(previous.entries, { ...input, conversationId: videoContextId(video.youtubeId) });
      repeated = result.duplicate;
      return { ...previous, entries: result.entries, savedConversations: withVideoContext(previous, video) };
    });
    report(repeated ? "Already in your dictionary. Linked to this video." : "Saved to your dictionary and this video.");
    // No check for natural wording here: the phrase is how the video's speakers said it.
    if (!repeated) tagSaved(input);
  }
  // Quietly tag a word just saved: what it is, and the form it is in. A failed
  // request leaves it untagged, for the Dictionary's "tag them" job to pick up.
  function tagSaved(input: DictionaryInput) {
    if (settings.mode !== "api") return;
    void tagWords([input], { ...settings, native: input.native, target: input.target })
      .then(([tags]) => (tags ? mutate((previous) => ({ ...previous, entries: previous.entries.map((entry) =>
        entry.phrase === input.phrase && entry.target === input.target && entry.tags === undefined ? { ...entry, tags } : entry) })) : undefined))
      .catch(() => {});
  }
  // Tag every word that has no tags yet, a batch at a time, one language at a
  // time. Each batch is saved as it arrives, so stopping part-way loses nothing.
  async function tagDictionary() {
    const waiting = untagged(data!.entries);
    if (!waiting.length || bulkTagging) return;
    stopBulkTagging.current = false;
    let done = 0;
    setBulkTagging({ done, total: waiting.length });
    try {
      for (const pair of [...new Set(waiting.map((entry) => `${entry.native}|${entry.target}`))]) {
        const words = waiting.filter((entry) => `${entry.native}|${entry.target}` === pair);
        for (let at = 0; at < words.length && !stopBulkTagging.current; at += 25) {
          const batch = words.slice(at, at + 25);
          const tags = await tagWords(batch, { ...settings, native: batch[0].native, target: batch[0].target });
          const found = new Map(batch.flatMap((entry, index) => (tags[index] ? [[entry.id, tags[index]!] as const] : [])));
          if (found.size) await mutate((previous) => ({ ...previous, entries: previous.entries.map((entry) => (found.has(entry.id) ? { ...entry, tags: found.get(entry.id) } : entry)) }));
          done += batch.length;
          setBulkTagging({ done, total: waiting.length });
        }
      }
    } catch (error: any) {
      if (isPaywallError(error)) openPaywall();
      else report(`Tagging stopped: ${error.message ?? String(error)}. What was tagged is saved.`);
    } finally {
      setBulkTagging(null);
    }
  }
  // Have starters written for the lessons and themes that have none, a few at
  // a time, and keep them. A request that fails is left for the next time.
  async function prepareStarters(chat: Conversation) {
    // Called from an effect, so it reads the settings for itself.
    const settings = managedSettings(data!.settings, !!account);
    if (writingStarters.current || settings.mode !== "api") return;
    const waiting = topicsWithoutStarters(recallTopics(data!.savedConversations, data!.conversations, data!.entries, chat), data!.starters ?? {}, chat);
    if (!waiting.length) return;
    writingStarters.current = true;
    try {
      for (let at = 0; at < waiting.length; at += starterBatch) {
        const batch = waiting.slice(at, at + starterBatch);
        const written = await writeStarters(starterRequest(batch), { ...settings, native: chat.native, target: chat.target });
        await mutate((previous) => ({ ...previous, starters: withStarters(previous.starters ?? {}, batch, written, chat) }));
      }
    } catch {} finally {
      writingStarters.current = false;
    }
  }
  // A suggestion was tapped: ten words of its lesson or theme go in the box,
  // and the partner opens with the question, in the language being learned.
  async function startFromSuggestion(suggestion: Suggestion) {
    if (busy || conversation.messages.length) return;
    const words = wordsForKey(data!.entries, suggestion.key, conversation);
    const messageId = id();
    const text = suggestion.starter.target;
    await updateChat((item) => (item.messages.length ? item : {
      ...withWordsToRecall(item, suggestion.kind === "theme" ? shuffled(words) : words, suggestion.key),
      messages: [{ id: messageId, role: "assistant" as const, text, final: true, createdAt: new Date().toISOString(), ...(settings.mode === "api" ? { provider: settings.provider } : {}) }],
    }));
    afterReply(conversation, messageId, text);
    if (settings.autoSpeak) await audio.play("chat", spokenMessage(text, conversation), conversation.target);
  }
  // Put words into themes, a text at a time: each video or saved conversation
  // with its words, then the words saved on their own. Each text is saved as
  // it comes back, so stopping part-way loses nothing. Without `all` only the
  // words not yet looked at are done; with it every word is done again, which
  // is how words reach a theme the learner has just added.
  async function runThemes(all = false) {
    if (themingNow.current || settings.mode !== "api") return;
    const sources = data!.savedConversations.map((context) => {
      const video = allVideos.find((item) => videoContextId(item.youtubeId) === context.id);
      return { id: context.id, text: video?.lines.length ? video.lines.map((line) => line.text.trim()).filter(Boolean).join(" ") : (context.script || context.outline || context.summary || context.description || "") };
    });
    const jobs = themeJobs(data!.entries, sources, all);
    if (!jobs.length) return;
    themingNow.current = true;
    const total = jobs.reduce((sum, job) => sum + job.entries.length, 0);
    let done = 0;
    setTheming({ done, total });
    // Themes found in one text are on offer to the next.
    let themes = knownThemes(all ? [] : data!.entries, data!.settings.themes);
    // A text that fails is passed over and the rest go on: its words stay
    // unlooked-at and are tried again the next time the dictionary is opened.
    let missed = 0, running = 0, why = "";
    try {
      for (const job of jobs) {
        try {
          const found = await findThemes(job.text, job.entries, themes, { ...settings, native: job.entries[0].native, target: job.entries[0].target });
          themes = [...new Set([...themes, ...found.themes.flat().map(themeName)])].filter(Boolean);
          await mutate((previous) => ({ ...previous, entries: withThemes(previous.entries, job, found, all) }));
          running = 0;
        } catch (error: any) {
          if (isPaywallError(error)) throw error;
          missed += job.entries.length;
          why = error.message ?? String(error);
          // Three in a row failing is not one slow text: something is wrong, and going on would only waste requests.
          if (++running >= 3) throw error;
        }
        done += job.entries.length;
        setTheming({ done, total });
      }
      if (missed) report(`Themes could not be found for ${missed} of ${total} words (${why}). They will be tried again when you next open the dictionary.`);
    } catch (error: any) {
      if (isPaywallError(error)) openPaywall();
      else report(`Finding themes stopped: ${error.message ?? String(error)}. What was done is saved.`);
    } finally {
      themingNow.current = false;
      setTheming(null);
    }
  }
  // Check every phrase saved before reviews existed, a couple at a time. Each
  // result is saved as it arrives, so stopping part-way loses nothing.
  async function reviewDictionary() {
    const waiting = unreviewed(data!.entries);
    if (!waiting.length || bulkReview) return;
    stopBulkReview.current = false;
    let done = 0, found = 0, next = 0;
    setBulkReview({ done, found, total: waiting.length });
    try {
      await Promise.all([0, 1].map(async () => {
        while (next < waiting.length && !stopBulkReview.current) {
          const entry = waiting[next++];
          const suggestion = await reviewPhrase(entry, { ...settings, native: entry.native, target: entry.target });
          await mutate((previous) => ({ ...previous, entries: markReviewed(previous.entries, entry.id, suggestion) }));
          done++;
          if (suggestion) found++;
          setBulkReview({ done, found, total: waiting.length });
        }
      }));
      report(`Checked ${done} ${done === 1 ? "phrase" : "phrases"}: ${found ? `${found} could be said more naturally. Look for “More natural” on their cards.` : "all fine as they are."}`);
    } catch (error: any) {
      stopBulkReview.current = true;
      report(`Stopped after ${done} of ${waiting.length}: ${error.message ?? String(error)}. The rest are still waiting.`);
    } finally {
      setBulkReview(null);
    }
  }
  // Take the suggested phrase in place of the saved one, or drop the suggestion.
  function settleSuggestion(entry: Entry, accept: boolean) {
    return mutate((previous) => ({
      ...previous,
      entries: previous.entries.map((old) => {
        if (old.id !== entry.id || !old.suggestion) return old;
        const { suggestion, ...rest } = old;
        return accept ? { ...rest, phrase: suggestion.phrase } : rest;
      }),
    }));
  }
  function updateConversation(
    messages: Message[],
    conversationId = conversation.id,
  ) {
    return mutate((previous) => ({
      ...previous,
      conversations: previous.conversations.map((item) =>
        item.id === conversationId
          ? {
              ...item,
              messages,
              title: conversationTitle({ ...item, messages }),
            }
          : item,
      ),
    }));
  }
  function openFeedback() {
    if (!account) { setGuest(false); return; }
    Keyboard.dismiss();
    void audio.stop();
    setDrawerOpen(false); setSelection(null); setEditingEntry(null); setContextSheet(null);
    if (!feedbackDraft) setFeedbackLanguage(settings.native);
    setNotice(""); setPanel("feedback");
  }
  async function send(retry = false) {
    clearHighlight();
    if (trial.blocked && data!.settings.mode === "api") { openPaywall(); return; }
    const text = composerRef.current.trim();
    if ((!text && !retry) || busy) return;
    preserveTranscriptPosition.current = false;
    setBusy(true);
    await audio.pause();
    let messages = conversation.messages;
    try {
      if (!retry) {
        messages = [
          ...messages,
          {
            id: id(),
            role: "user",
            text,
            final: true,
            createdAt: new Date().toISOString(),
          },
        ];
        await updateConversation(messages);
        draft("");
        // A turn said aloud counts toward the day's conversation; a typed one does not.
        if (spoke.current) days.addSpokenTurn();
      }
      if (
        conversation.practiceOf &&
        (!contextsReady || !dictionaryReady || !activeContext)
      )
        throw new Error("Wait for your saved conversation and words to load");
      // Which forms to use for the learner is asked once, ever, not in every conversation.
      const askSpeaker = !data!.settings.speaker && !data!.settings.speakerAsked;
      // In a video's discussion the partner is the coach: it has the questions
      // written for the video and takes the learner through them.
      const prepared = conversation.video ? coachQuestionsOf(conversation) : [];
      const drill = conversation.grammar?.point && conversation.drill?.items.length ? conversation.drill : undefined;
      // After a batch of a video's questions the learner talks freely and tries
      // to use the phrases that were its hints. Which of those still left are in
      // what they just said is asked alongside the reply; failing to find out finds none.
      const left = recallLeft(conversation);
      const said = messages.filter((message) => message.role === "user").at(-1)?.text ?? "";
      const using = conversation.recall && left.length
        ? recalledPhrases(said, left.map((word) => word.phrase), settings).catch(() => null)
        : undefined;
      // This turn answers the last question of the batch: the recall round begins after the reply.
      const finishing = !conversation.recall && questionsDone(conversation);
      const { text: answer, corrections, meant, speaker, question: number } = await replyWithCorrections(
        messages,
        settings,
        conversation.practiceOf && activeContext
          ? practiceContext(activeContext, data!.entries)
          : undefined,
        conversation.grammar,
        conversation.roleplay,
        account?.displayName?.trim().split(/\s+/)[0],
        // Which video is being discussed; the server adds what it is about.
        conversation.video ? { ...conversation.video, words: [] } : undefined,
        askSpeaker,
        // In an ordinary chat the partner is told what the learner has saved in it.
        conversation.video ? undefined : contextEntries(data!.entries, contextId(conversation)),
        prepared.length ? { questions: prepared.map((item) => item.question), asked: askedNumbers(conversation), recall: !!conversation.recall } : undefined,
        // In a drill the coach marks the item in front of the learner and says which comes next.
        drill ? {
          ...(drill.given ? { current: { ...drill.items[drill.given - 1], number: drill.given } } : {}),
          ...(drill.items[drill.given] ? { next: { ...drill.items[drill.given], number: drill.given + 1 } } : {}),
        } : undefined,
      );
      const replyId = id();
      // The coach says which question it asked; that question's hints go under the reply.
      const asked = number ? prepared[number - 1] : undefined;
      const hints = asked ? coachHints(asked, contextEntries(data!.entries, conversation.id).map((entry) => entry.phrase)) : "";
      // The partner asked, or worked out, whether the learner is a man or a woman.
      if ((speaker && speaker !== data!.settings.speaker) || askSpeaker)
        await mutate((p) => ({ ...p, settings: { ...p.settings, ...(speaker ? { speaker } : {}), ...(askSpeaker ? { speakerAsked: true } : {}) } }));
      await updateConversation([
        ...messages,
        {
          id: replyId,
          role: "assistant",
          text: answer,
          final: true,
          createdAt: new Date().toISOString(),
          ...(settings.mode === "api" ? { provider: settings.provider } : {}),
          ...(corrections ? { corrections } : {}),
          ...(meant ? { meant } : {}),
          ...(hints ? { hints } : {}),
        },
      ]);
      if (asked)
        await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id !== conversation.id ? item : withQuestionAsked(item, number!))) }));
      // Phrases the learner brought in come off the list.
      const checked = using ? await using : [];
      // Said plainly when it could not be checked, so that phrases staying put is not taken for none being found.
      if (checked === null) report("Your reply is in, but which phrases you used could not be checked this time.");
      const used = (checked ?? []).map((index) => left[index].phrase);
      if (used.length)
        await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id && item.recall ? { ...item, recall: { ...item.recall, found: [...new Set([...item.recall.found, ...used])].slice(0, 10) } } : item)) }));
      // The batch is done: the phrases that were its hints, for the learner to bring into talking freely.
      if (finishing) {
        const words = recallWords(conversation, contextEntries(data!.entries, conversation.id).map((entry) => entry.phrase));
        await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id ? { ...item, recall: { words, found: [] } } : item)) }));
      }
      // The learner was given the next item of the drill: more are written when few are left.
      if (drill && number === drill.given + 1) {
        await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id && item.drill ? { ...item, drill: { ...item.drill, given: number } } : item)) }));
        if (drill.items.length - number <= drillLow) void moreDrillItems({ ...conversation, drill });
      }
      afterReply(conversation, replyId, answer);
      if (spoke.current && settings.autoSpeak)
        await audio.play("chat", spokenMessage(answer, conversation), conversation.target);
      spoke.current = false;
    } catch (e: any) {
      if (isPaywallError(e)) openPaywall();
      else report(
        `Reply unavailable: ${e.message}. Your turn is saved; use “Retry reply”.`,
      );
    } finally {
      setBusy(false);
    }
  }
  function changeTab(next: Tab) {
    clearHighlight();
    void audio.stop();
    setTab(next);
    setReveal(false);
    setPreview(false);
    setNotice("");
  }
  async function newChat(
    native = data!.settings.native,
    target = data!.settings.target,
  ) {
    preserveTranscriptPosition.current = false;
    await audio.stop();
    const next = makeConversation(native, target, false);
    await mutate((previous) => ({
      ...previous,
      activeConversationId: next.id,
      conversations: [next, ...previous.conversations],
    }));
    draft("");
    setPanel(null);
    setTab("chat");
  }
  async function startRoleplay(scenario: RoleplayScenario) {
    if (trial.blocked && data!.settings.mode === "api") { openPaywall(); return; }
    preserveTranscriptPosition.current = false;
    await audio.stop();
    const next = makeRoleplayConversation(scenario, conversation.native, conversation.target);
    await mutate((previous) => ({
      ...previous,
      activeConversationId: next.id,
      conversations: [next, ...previous.conversations],
    }));
    draft("");
    setPanel(null);
    setTab("chat");
    try {
      await prepareRoleplayOpening(next);
    } catch (error: any) {
      if (isPaywallError(error)) openPaywall();
      else report(`Your roleplay is saved. Tap “Retry roleplay” to load its opening: ${error.message ?? String(error)}`);
    }
  }
  // Words saved from this video before saving recorded where they came from are linked to it now.
  async function openVideo(video: Video) {
    void audio.stop();
    setWatching(video);
    if (!linkVideoEntries(data!.entries, video).linked) return;
    await mutate((previous) => {
      const { entries, linked } = linkVideoEntries(previous.entries, video);
      return linked ? { ...previous, entries, savedConversations: withVideoContext(previous, video) } : previous;
    }).catch(() => {});
  }
  // What is added to a reply once it is on screen, each by a request of its
  // own: its translation, and any of the learner's saved words that would suit
  // an answer. Neither holds the conversation up, and a failure of either
  // simply leaves the reply as it is. Lessons and roleplays lay out their own
  // translations and are left alone.
  function afterReply(chat: Conversation, messageId: string, text: string) {
    if (settings.mode !== "api" || chat.practiceOf || chat.grammar || chat.roleplay) return;
    const languages = { ...settings, native: chat.native, target: chat.target };
    const add = (fields: Partial<Message>) => mutate((previous) => ({
      ...previous,
      conversations: previous.conversations.map((item) => item.id !== chat.id ? item
        : { ...item, messages: item.messages.map((message) => (message.id === messageId ? { ...message, ...fields } : message)) }),
    })).catch(() => {});
    if (translatesReplies(languages))
      void translate(text, chat.target, chat.native, [], languages)
        .then((translation) => { if (translation?.trim() && translation.trim() !== text.trim()) void add({ translation: translation.trim().slice(0, 8000) }); })
        .catch(() => {});
    // A video's discussion has its questions prepared, each with its word; more
    // are made as the conversation goes on. An ordinary chat, with its few saved
    // words, has them looked through for one that suits the question just asked.
    // A discussion begun before its questions were written gets them now, for the turns to come.
    if (chat.video) return void prepareVideoQuestions(chat);
    const words = contextEntries(data!.entries, contextId(chat));
    if (words.length && /[?？]/.test(text))
      void partnerHints(text, words, languages).then((hints) => { if (hints) void add({ hints }); }).catch(() => {});
  }
  // A word suggested under a question in a video's discussion, taken by the
  // learner as their own: saved with the line of the video it comes from, and
  // shown from then on as one of theirs.
  async function saveSuggestedHint(messageId: string, phrase: string, meaning: string) {
    if (!conversation.video || !phrase || !meaning) return;
    const video = allVideos.find((item) => item.youtubeId === conversation.video!.youtubeId);
    const line = lineWith(video, phrase);
    const input = { phrase, meaning, native: conversation.native, target: conversation.target, ...(line?.translation ? { example: { text: line.text.trim().slice(0, 600), translation: line.translation } } : {}) };
    await mutate((previous) => ({
      ...previous,
      entries: saveEntry(previous.entries, { ...input, conversationId: conversation.id }).entries,
      conversations: previous.conversations.map((item) => (item.id !== conversation.id ? item
        : { ...item, messages: item.messages.map((message) => (message.id === messageId && message.hints ? { ...message, hints: withHintSaved(message.hints, phrase) } : message)) })),
    }));
    report("Saved to your dictionary and this video.");
  }
  // The learner's saved words for a drill's writer: for a session on a case, those tagged as being in it.
  function drillWords(chat: Conversation) {
    return chat.grammar ? wordsForDrill(data!.entries.filter((entry) => entry.target === chat.target && entry.native === chat.native), chat.grammar.id) : [];
  }
  // More items for a drill that is running low, different from those it has.
  async function moreDrillItems(chat: Conversation) {
    if (!chat.grammar || !chat.drill || settings.mode !== "api" || chat.drill.items.length >= 380 || preparing.current.has(chat.id)) return;
    preparing.current.add(chat.id);
    try {
      const more = await drillItems({ ...settings, native: chat.native, target: chat.target }, chat.grammar, chat.drill.items.map((item) => item.sentence), drillWords(chat));
      await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === chat.id && item.drill
        ? { ...item, drill: { ...item.drill, items: [...item.drill.items, ...more.filter((added) => !item.drill!.items.some((had) => had.said === added.said))].slice(0, 400) } }
        : item)) }));
    } catch {} finally {
      preparing.current.delete(chat.id);
    }
  }
  // Have the questions for a video written, once, with their hints, and keep
  // them with its discussion. Returns the discussion with them, or as it was
  // if they could not be written; the partner then asks from the transcript alone.
  // With `fresh`, a new set is written in place of the one there, different from it.
  async function prepareVideoQuestions(chat: Conversation, fresh = false): Promise<Conversation> {
    if (!chat.video || settings.mode !== "api" || (!fresh && allCoachQuestionsOf(chat).length) || preparing.current.has(chat.id)) return chat;
    preparing.current.add(chat.id);
    try {
      const written = await videoQuestions({ ...settings, native: chat.native, target: chat.target }, chat.video,
        // What the learner saved from the video is marked in the transcript for the writer.
        contextEntries(data!.entries, chat.id).map((entry) => entry.phrase),
        fresh ? allCoachQuestionsOf(chat).map((item) => item.question) : []);
      if (!written.length) return chat;
      const questions = written.slice(0, 60).map((item) => ({ phrase: "", meaning: "", question: item.question, translation: item.translation, hints: item.hints.slice(0, 8) }));
      // A newly written set starts at its first session.
      await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => {
        if (item.id !== chat.id) return item;
        const { recall: _recall, ...rest } = item;
        return { ...rest, questions, session: 0 };
      }) }));
      const { recall: _recall, ...rest } = chat;
      return { ...rest, questions, session: 0 };
    } catch {
      return chat;
    } finally {
      preparing.current.delete(chat.id);
    }
  }
  // The one discussion of a video: opened if it exists, started if not.
  async function discussVideo(video: Video) {
    if (trial.blocked && data!.settings.mode === "api") { openPaywall(); return; }
    preserveTranscriptPosition.current = false;
    await audio.stop();
    const id = videoContextId(video.youtubeId);
    const existing = data!.conversations.find((item) => item.id === id);
    const next = existing ?? makeVideoConversation(video, conversation.native);
    await mutate((previous) => ({
      ...previous,
      activeConversationId: id,
      conversations: previous.conversations.some((item) => item.id === id) ? previous.conversations : [next, ...previous.conversations],
      savedConversations: withVideoContext(previous, video),
    }));
    draft("");
    setWatching(null);
    setPanel(null);
    setTab("chat");
    if (!next.messages.length) await openVideoDiscussion(next);
  }
  // The partner speaks first, with a question about the video.
  async function openVideoDiscussion(next: Conversation) {
    if (!next.video) return;
    const openingSettings = { ...managedSettings(data!.settings, !!account), native: next.native, target: next.target };
    setBusy(true);
    try {
      // Writing the questions takes a little while, the first time a video is discussed.
      if (!allCoachQuestionsOf(next).length) setNotice("Preparing questions about the video…");
      const ready = await prepareVideoQuestions(next);
      setNotice("");
      const prepared = coachQuestionsOf(ready);
      const { text: answer, question: number } = await replyWithCorrections([{
        id: id(), role: "user", text: "I have just watched the video. Start the conversation.", final: true, createdAt: new Date().toISOString(),
      }], openingSettings, undefined, undefined, undefined, undefined, { ...next.video, words: [] }, false, undefined,
        prepared.length ? { questions: prepared.map((item) => item.question), asked: [] } : undefined);
      const openingId = id();
      const first = number ? prepared[number - 1] : undefined;
      const firstHints = first ? coachHints(first, contextEntries(data!.entries, next.id).map((entry) => entry.phrase)) : "";
      await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) =>
        item.id === next.id && !item.messages.length ? { ...(first ? withQuestionAsked(item, number!) : item), messages: [{
          id: openingId, role: "assistant" as const, text: answer, final: true, createdAt: new Date().toISOString(),
          ...(openingSettings.mode === "api" ? { provider: openingSettings.provider } : {}),
          ...(firstHints ? { hints: firstHints } : {}),
        }] } : item,
      ) }));
      afterReply(ready, openingId, answer);
      if (openingSettings.autoSpeak) await audio.play("chat", spokenMessage(answer, next), next.target);
    } catch (error: any) {
      if (isPaywallError(error)) openPaywall();
      else report(`Your partner could not start the discussion: ${error.message ?? String(error)}. Say something to begin.`);
    } finally {
      setBusy(false);
    }
  }
  // Clear the discussion and begin it again. The video's words are kept.
  async function restartVideoDiscussion() {
    if (!conversation.video || busy) return;
    await audio.stop();
    // What has been asked is forgotten, and a video with many questions moves
    // on to its next session of them.
    const cleared = { ...withNextSession(conversation), messages: [] };
    await updateConversation([]);
    await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => item.id === cleared.id
      ? { ...withNextSession(item), title: conversation.video!.title } : item) }));
    draft("");
    await openVideoDiscussion(cleared);
  }
  // On from a recall round to the next batch of questions, in the same
  // conversation: its first question is put to the learner as it was written.
  // After the last batch a new set of questions is written instead.
  async function moreVideoQuestions() {
    if (!conversation.video || busy) return;
    const { session, sessions } = sessionOf(conversation);
    if (session + 1 >= sessions) return newVideoQuestions();
    await audio.stop();
    const first = coachQuestionsOf(withNextSession(conversation))[0];
    if (!first) return;
    const messageId = id();
    const hints = coachHints(first, contextEntries(data!.entries, conversation.id).map((entry) => entry.phrase));
    await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id
      ? { ...withQuestionAsked(withNextSession(item), 1), messages: [...item.messages, {
          id: messageId, role: "assistant" as const, text: first.question, final: true, createdAt: new Date().toISOString(),
          ...(settings.mode === "api" ? { provider: settings.provider } : {}),
          ...(hints ? { hints } : {}),
        }] }
      : item)) }));
    afterReply(conversation, messageId, first.question);
    if (settings.autoSpeak) await audio.play("chat", spokenMessage(first.question, conversation), conversation.target);
  }
  // Clear the discussion and begin it again with a new set of questions.
  async function newVideoQuestions() {
    if (!conversation.video || busy) return;
    await audio.stop();
    setBusy(true);
    setNotice("Writing new questions about the video…");
    let fresh = conversation;
    try {
      fresh = await prepareVideoQuestions(conversation, true);
    } finally {
      setBusy(false);
      setNotice("");
    }
    if (fresh === conversation) { report("New questions could not be written just now. The conversation is as it was."); return; }
    await updateConversation([]);
    draft("");
    await openVideoDiscussion({ ...fresh, messages: [] });
  }
  async function prepareRoleplayOpening(next: Conversation) {
    if (!next.roleplay) throw new Error("This conversation has no roleplay scenario.");
    const openingSettings = { ...managedSettings(data!.settings, !!account), native: next.native, target: next.target };
    const answer = await reply([{
      id: id(), role: "user", text: "Start the roleplay as the partner character.", final: true, createdAt: new Date().toISOString(),
    }], openingSettings, undefined, undefined, next.roleplay);
    await mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) =>
      item.id === next.id && !item.messages.length ? { ...item, messages: [{
        id: id(), role: "assistant" as const, text: answer, final: true, createdAt: new Date().toISOString(),
        ...(openingSettings.mode === "api" ? { provider: openingSettings.provider } : {}),
      }] } : item,
    ) }));
    setNotice("");
    if (openingSettings.autoSpeak) await audio.play("chat", spokenMessage(answer, next), next.target);
  }
  async function startGrammar(topic: GrammarTopic) {
    if (trial.blocked && data!.settings.mode === "api") { openPaywall(); return; }
    preserveTranscriptPosition.current = false;
    await audio.stop();
    const next = makeGrammarConversation(
      topic,
      conversation.native,
      conversation.target,
    );
    await mutate((previous) => ({
      ...previous,
      activeConversationId: next.id,
      conversations: [next, ...previous.conversations],
    }));
    draft("");
    setPanel(null);
    setTab("chat");
    try {
      await prepareGrammarOpening(next);
    } catch (error: any) {
      if (isPaywallError(error)) openPaywall();
      else report(
        `The lesson is ready, but its opening prompt could not load. Tap “Retry lesson” below: ${error.message ?? String(error)}`,
      );
    }
  }
  async function prepareGrammarOpening(next: Conversation) {
    if (!next.grammar) throw new Error("This conversation has no grammar topic.");
    const startMessage: Message = {
      id: id(),
      role: "user",
      text: "Start our conversation with the curriculum’s opening prompt. I have already studied this grammar and want to practise it.",
      final: true,
      createdAt: new Date().toISOString(),
    };
    const openingSettings = {
      ...managedSettings(data!.settings, !!account),
      native: next.native,
      target: next.target,
    };
    // A drill's items are written before it opens, different from any it had
    // before. If they cannot be written the coach makes items up as it goes.
    let items: DrillItem[] = [];
    if (next.grammar.point && openingSettings.mode === "api")
      try {
        items = await drillItems(openingSettings, next.grammar, next.drill?.items.map((item) => item.sentence), drillWords(next));
      } catch {}
    const { text: answer, question: first } = await replyWithCorrections(
      [startMessage],
      openingSettings,
      undefined,
      next.grammar,
      undefined, undefined, undefined, false, undefined, undefined,
      items.length ? { next: { ...items[0], number: 1 } } : undefined,
    );
    await mutate((previous) => ({
      ...previous,
      conversations: previous.conversations.map((item) =>
        item.id === next.id && !item.messages.length
          ? {
              ...item,
              ...(items.length ? { drill: { items, given: first === 1 ? 1 : 0 } } : {}),
              messages: [
                {
                  id: id(),
                  role: "assistant" as const,
                  text: answer,
                  final: true,
                  createdAt: new Date().toISOString(),
                  ...(openingSettings.mode === "api"
                    ? { provider: openingSettings.provider }
                    : {}),
                },
              ],
            }
          : item,
      ),
    }));
    setNotice("");
    if (openingSettings.autoSpeak)
      await audio.play("chat", spokenMessage(answer, next, true), next.target);
  }
  async function openConversation(id: string) {
    preserveTranscriptPosition.current = false;
    await audio.stop();
    if (id !== conversation.id) {
      await mutate((p) => ({ ...p, activeConversationId: id }));
      draft("");
    }
    changeTab("chat");
  }
  function latestContextChat(context: SavedConversation) {
    return recentConversations(data!.conversations).find(
      (chat) => contextId(chat) === context.id && chat.messages.length,
    );
  }
  async function saveContext(context: SavedConversation) {
    await mutate((previous) => ({
      ...previous,
      conversations: previous.conversations.map((chat) =>
        contextId(chat) === context.id
          ? { ...chat, title: context.title }
          : chat,
      ),
      savedConversations: [
        context,
        ...previous.savedConversations.filter((old) => old.id !== context.id),
      ],
    }));
  }
  // The read-aloud script is made in two steps from the chat on this phone.
  // Step one gathers what the learner said into an outline in their own
  // language; `feedback` asks for changes to the outline already there.
  // `change` asks for changes to the outline already there: to the whole piece,
  // to one paragraph of it, or to take a paragraph out.
  async function scriptWork(
    context: SavedConversation,
    step: "outline" | "script",
    change?: { feedback: string; paragraph?: number } | { remove: number },
  ) {
    const source = latestContextChat(context);
    const lastMessageId = source?.messages.at(-1)?.id;
    const chat = source?.messages.some((message) => message.role === "user") ? source.messages : undefined;
    const languages = { ...settings, native: context.native, target: context.target };
    setScriptBusy({ id: context.id, step });
    try {
      // Read the saved conversation again afterwards, to keep edits made meanwhile.
      const latest = () => latestSaved.current.find((old) => old.id === context.id) ?? context;
      // A changed outline makes the old script out of date, so it is dropped.
      const saveOutline = (outline: string, points = context.outlinePoints, sourceId = context.outlineSourceMessageId) => {
        const { script, ...rest } = latest();
        return saveContext({
          ...rest, outline,
          ...(points ? { outlinePoints: points.slice(0, 20000) } : {}),
          ...(sourceId ? { outlineSourceMessageId: sourceId } : {}),
        });
      };
      const saved = contextEntries(data!.entries, context.id);
      if (step === "outline" && change && context.outline) {
        // Changes work from the outline and its points, so they need no chat on this phone.
        if ("remove" in change) return await saveOutline(replaceParagraph(context.outline, change.remove, ""));
        const selected = change.paragraph === undefined ? undefined : paragraphs(context.outline)[change.paragraph];
        const { outline: revised } = await conversationOutline([], languages, saved, {
          draft: selected ?? context.outline, feedback: change.feedback, points: context.outlinePoints,
          ...(selected ? { whole: context.outline } : {}),
        });
        // If the whole piece comes back for one paragraph, take it as the whole piece.
        const cameBackWhole = paragraphs(revised).length >= paragraphs(context.outline).length && revised.length > context.outline.length * 0.7;
        await saveOutline(selected && !cameBackWhole ? replaceParagraph(context.outline, change.paragraph!, revised) : revised);
      } else if (step === "outline") {
        if (!chat || !lastMessageId) throw new Error("The chat for this conversation is not on this phone.");
        const { outline, points } = await conversationOutline(chat, languages, saved);
        await saveOutline(outline, points, lastMessageId);
      } else {
        const script = await conversationScript(
          context.outline ?? "",
          chat ?? [],
          languages,
          saved,
          data!.entries.filter((entry) => entry.target === context.target && !saved.includes(entry)),
        );
        await saveContext({ ...latest(), script });
      }
    } finally {
      setScriptBusy(null);
    }
  }
  // A saved conversation gets its outline without being asked, the first time
  // it is saved from the sheet or opened. Later changes are the learner's call.
  function outlineIfMissing(context: SavedConversation) {
    if (settings.mode !== "api" || context.outline || scriptBusy || !latestContextChat(context)?.messages.some((message) => message.role === "user")) return;
    // This summary is started for the learner, not by them, and takes a minute
    // or more. If the connection drops part-way (the phone locking is enough),
    // it is tried once more, and a second failure is said quietly: it will be
    // tried again the next time the conversation is opened.
    const dropped = (error: any) => /^(internal|unavailable|deadline-exceeded)\b/i.test(String(error?.code ?? error?.message ?? "").replace(/^functions\//, ""));
    void scriptWork(context, "outline")
      .catch((error) => {
        if (!dropped(error)) throw error;
        return new Promise((resolve) => setTimeout(resolve, 3000)).then(() => scriptWork(context, "outline"));
      })
      .catch((error) => report(dropped(error)
        ? "The summary of this conversation did not finish. It will be tried again when you next open it."
        : `Could not summarise the conversation: ${error.message ?? String(error)}`));
  }
  function openContext(context: SavedConversation) {
    setContextSheet(context);
    outlineIfMissing(context);
  }
  async function openSaveConversationSheet() {
    if (!account) {
      setGuest(false);
      return;
    }
    if (!contextsReady)
      throw new Error("Wait for your saved conversations to load.");
    let summary = "";
    if (settings.mode === "api" && conversation.messages.length) {
      try {
        summary = await summarizeConversation(
          conversation.messages,
          settings,
          "",
        );
      } catch (error: any) {
        report(
          `Could not prepare a draft summary: ${error.message ?? String(error)}`,
        );
      }
    }
    setContextSheet(draftConversationContext(conversation, summary));
  }
  async function repeatConversation(context: SavedConversation) {
    if (trial.blocked && data!.settings.mode === "api") { openPaywall(); return; }
    preserveTranscriptPosition.current = false;
    await audio.stop();
    if (!dictionaryReady || !contextsReady)
      throw new Error("Wait for your saved conversation and words to load.");
    // A video has one discussion, not a new chat each time.
    const videoChat = data!.conversations.find((item) => item.id === context.id && item.video);
    if (videoChat) {
      await mutate((previous) => ({ ...previous, activeConversationId: videoChat.id }));
      draft("");
      setContextSheet(null);
      setPanel(null);
      changeTab("chat");
      if (!videoChat.messages.length) await openVideoDiscussion(videoChat);
      return;
    }
    let readyContext = context;
    const source = latestContextChat(context);
    const lastMessageId = source?.messages.at(-1)?.id;
    if (
      source &&
      lastMessageId !== context.summarySourceMessageId &&
      settings.mode === "api"
    ) {
      readyContext = {
        ...context,
        summary: await summarizeConversation(
          source.messages,
          { ...settings, native: context.native, target: context.target },
          context.summary,
        ),
        summarySourceMessageId: lastMessageId!,
        updatedAt: new Date().toISOString(),
      };
      await saveContext(readyContext);
    }
    practiceContext(readyContext, data!.entries);
    const next = makePracticeConversation(readyContext);
    await mutate((previous) => ({
      ...previous,
      activeConversationId: next.id,
      conversations: [next, ...previous.conversations],
    }));
    draft("");
    setContextSheet(null);
    setPanel(null);
    changeTab("chat");
  }
  const sheetContext =
    contextSheet &&
    (data.savedConversations.find(
      (context) => context.id === contextSheet.id,
    ) ??
      contextSheet);
  const sheetIsNew = !!(
    sheetContext &&
    !data.savedConversations.some((context) => context.id === sheetContext.id)
  );
  const sheetSource = sheetContext
    ? latestContextChat(sheetContext)
    : undefined;
  const sheetSummaryLanguage = sheetContext?.native;
  // Where the learner is in a video's questions, or in recalling its phrases after them.
  const progress = conversation.video && coachQuestionsOf(conversation).length
    ? conversation.recall
      ? !conversation.recall.words.length ? "" : recallLeft(conversation).length ? `${recallLeft(conversation).length} of ${conversation.recall.words.length} phrases to use · ` : "All phrases used · "
      : questionProgress(conversation).asked ? `Question ${questionProgress(conversation).asked} of ${questionProgress(conversation).total} · ` : ""
    : "";
  const status = progress + (busy
    ? "Connecting · waiting for reply"
    : audioState === "listening"
      ? `Listening in ${languageName(audio.owner === "chat" ? conversation.target : conversation.native)}`
      : audioState === "speaking"
        ? "Speaking · tap pause to interrupt"
        : audioState === "connecting"
          ? "Connecting microphone…"
          : audioState === "error"
            ? "Microphone needs attention"
            : audioState === "paused"
              ? "Paused · ready when you are"
              : "Ready when you are");
  const filtered = data.entries.filter((e) =>
    (!tagFilter || e.tags?.includes(tagFilter)) &&
    (!themeFilter || e.themes?.includes(themeFilter)) &&
    `${e.phrase} ${e.meaning}`
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  const liveStats = unsavedTalkMs
    ? addTalkTime(data.stats, day, unsavedTalkMs, conversation.target)
    : data.stats;
  const showSaveConversation =
    tab === "chat" &&
    !conversation.practiceOf &&
    !conversation.grammar &&
    !activeContext;
  const firstAssistantMessageId = conversation.messages.find(
    ({ role }) => role === "assistant",
  )?.id;
  const savedDataStatus =
    account && !savedDataConnected
      ? { loaded: dictionaryReady && contextsReady }
      : undefined;
  const lastPartnerMessageId = conversation.messages.findLast((message) => message.role === "assistant")?.id;
  const hasConversationTitle = tab === "chat" && Boolean(
    conversation.messages.length || conversation.practiceOf || conversation.grammar || conversation.roleplay || activeContext,
  );
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.frame}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <AppHeader
          onFeedback={openFeedback}
          title={tab === "chat"
              ? hasConversationTitle
                ? (activeContext?.title ?? conversationTitle(conversation))
                : "Language Partner"
              : tab === "dictionary"
                ? "Dictionary"
                : tab === "conversations"
                  ? "Saved conversations"
                  : tab === "roleplay"
                    ? "Roleplay"
                  : tab === "grammar"
                    ? "Grammar"
                    : tab === "issues"
                      ? "Things to work on"
                    : tab === "videos"
                      ? "Watch and repeat"
                    : tab === "home"
                      ? "Language Partner"
                    : tab === "stats"
                      ? "My stats"
                      : "Practice"}
          prominent={hasConversationTitle}
          busy={busy}
          settingsLabel={tab === "chat" ? "Conversation settings" : "App settings"}
          onOpenMenu={() => {
            Keyboard.dismiss();
            void audio.pause();
            setDrawerOpen(true);
          }}
          onSettings={() => {
            void audio.stop();
            setPanel(tab === "chat" ? "conversation" : "account");
          }}
        />
        {savedDataStatus && (
          <SavedDataNotice loaded={savedDataStatus.loaded} />
        )}
        {tab === "chat" ? (
          <>
            {/* In an ordinary chat: words from an earlier conversation to use while talking,
                above the conversation and still there as it grows. */}
            {!conversation.practiceOf && !conversation.grammar && !conversation.roleplay && !conversation.video
              && (!!conversation.recall || !conversation.messages.length) && (
              <RecallBox
                chat={conversation}
                canAdd={recallTopics(data.savedConversations, data.conversations, data.entries, conversation).length > 0}
                onAddMore={() => setChoosingWords(true)}
                onChange={(fields) => void updateChat((item) => (item.recall ? { ...item, recall: { ...item.recall, ...fields } } : item))}
                onDismiss={() => void updateChat(withoutRecall)}
              />
            )}
            <ScrollView
              ref={transcript}
              style={{ flex: 1 }}
              contentContainerStyle={[
                styles.transcript,
                !conversation.messages.length && { flexGrow: 1 },
              ]}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => {
                if (preserveTranscriptPosition.current) return;
                if (conversation.practiceOf && !conversation.messages.length)
                  transcript.current?.scrollTo({ y: 0, animated: false });
                else transcript.current?.scrollToEnd({ animated: true });
              }}
            >
              {conversation.practiceOf && activeContext && (
                <PracticeIntroduction
                  key={conversation.id}
                  context={activeContext}
                  words={lessonWords(activeContext.id)}
                  onToggleTranslations={() => {
                    preserveTranscriptPosition.current = true;
                  }}
                />
              )}
              {conversation.practiceOf && !activeContext && (
                <Label muted>Loading your saved conversation…</Label>
              )}
              {conversation.roleplay && <RoleplayBrief scenario={conversation.roleplay} />}
              {conversation.video && (
                <View style={[s.card, { backgroundColor: c.pale }]}>
                  <Text style={s.eyebrow}>Talking about a video</Text>
                  <DisplayText style={s.title}>{conversation.video.title}</DisplayText>
                  {/* A video with many questions is taken a session at a time. */}
                  {sessionOf(conversation).sessions > 1 && (
                    <Label muted>
                      Part {sessionOf(conversation).session + 1} of {sessionOf(conversation).sessions} · {coachQuestionsOf(conversation).length} questions. Start again for the next part.
                    </Label>
                  )}
                  <View style={s.wrap}>
                    {(() => {
                      const video = allVideos.find((item) => item.youtubeId === conversation.video!.youtubeId);
                      return video ? <Button small icon={Play} onPress={() => void openVideo(video)}>Watch again</Button> : null;
                    })()}
                    {conversation.messages.length > 0 && (
                      <Button small icon={RotateCcw} disabled={busy} onPress={() => {
                        if (!restartingVideo) return setRestartingVideo(true);
                        setRestartingVideo(false);
                        void safely(restartVideoDiscussion);
                      }}>{restartingVideo ? "Confirm: clear and start again" : "Start conversation again"}</Button>
                    )}
                    {restartingVideo && <Button small onPress={() => setRestartingVideo(false)}>Keep it</Button>}
                    {conversation.messages.length > 0 && !restartingVideo && settings.mode === "api" && (
                      <Button small icon={RotateCcw} disabled={busy} onPress={() => {
                        if (!renewingQuestions) return setRenewingQuestions(true);
                        setRenewingQuestions(false);
                        void safely(newVideoQuestions);
                      }}>{renewingQuestions ? "Confirm: clear and ask new questions" : "New questions"}</Button>
                    )}
                    {renewingQuestions && <Button small onPress={() => setRenewingQuestions(false)}>Keep it</Button>}
                  </View>
                </View>
              )}
              {conversation.grammar && (
                <View style={[s.card, { backgroundColor: c.pale }]}>
                  <Text style={s.eyebrow}>Grammar focus</Text>
                  <DisplayText style={s.title}>{conversation.grammar.title}</DisplayText>
                  {conversation.grammar.openingPrompt
                    ? <GrammarPracticeCard grammar={conversation.grammar} />
                    : <Label muted>{conversation.grammar.description}</Label>}
                </View>
              )}
              {!conversation.messages.length &&
                !conversation.practiceOf &&
                !conversation.grammar && !conversation.roleplay && !conversation.video && (
                  <View style={styles.emptyChat}>
                    <DisplayText style={styles.greeting}>
                      What would you like{"\n"}to talk about?
                    </DisplayText>
                    <Label muted style={{ marginTop: 16 }}>
                      {languageName(conversation.native)} ↔{" "}
                      {languageName(conversation.target)}
                    </Label>
                    {/* Things a friend might ask, each with one of the learner's lessons or themes behind it.
                        One starts the chat on it, with ten of that lesson's or theme's words to use. */}
                    {!conversation.recall && (
                      <ChatStarters
                        chat={conversation}
                        topics={recallTopics(data.savedConversations, data.conversations, data.entries, conversation)}
                        starters={data.starters ?? {}}
                        onPick={(suggestion) => void safely(() => startFromSuggestion(suggestion))}
                      />
                    )}
                    {recallTopics(data.savedConversations, data.conversations, data.entries, conversation).length > 0 && (
                      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setChoosingWords(true)} style={{ marginTop: 18 }}>
                        <Label muted style={{ textDecorationLine: "underline" }}>or select some words to practise</Label>
                      </Pressable>
                    )}
                  </View>
                )}
              {conversation.messages.map((message) => (
                <View
                  key={message.id}
                  style={[
                    styles.message,
                    message.role === "user" && styles.userMessage,
                  ]}
                >
                  <View
                    style={
                      message.role === "user" ? styles.userBubble : undefined
                    }
                  >
                    <SelectableMessage
                      message={message}
                      compact={!!conversation.grammar}
                      small={!!conversation.grammar?.point && message.id === firstAssistantMessageId}
                      accentRanges={
                        conversation.grammar &&
                        message.id === firstAssistantMessageId
                          ? grammarAccentRanges(
                              message.text,
                              conversation.grammar.id,
                              true,
                              !!conversation.grammar.point,
                            )
                          : undefined
                      }
                      enabled={
                        !busy &&
                        !panel &&
                        !selection &&
                        !drawerOpen &&
                        !contextSheet
                      }
                      onHighlight={(text) => lookUpHighlight(text, message)}
                      onSelect={(range) => {
                        void audio.pause();
                        setSelection({ message, range });
                      }}
                    />
                  </View>
                  {/* The same thing in the learner's own language: for reading, never read aloud. */}
                  {!!message.translation && <Text selectable style={styles.translationText}>{message.translation}</Text>}
                  {!!message.corrections && (
                    <View accessible accessibilityLabel={`Corrections. ${message.corrections}`} style={styles.corrections}>
                      <Text style={s.eyebrow}>Corrections</Text>
                      <Text selectable style={styles.correctionsText}>{message.corrections}</Text>
                    </View>
                  )}
                  {/* Saved words that would suit an answer, under the newest question only:
                      once it has been answered they have done their job. */}
                  {!!message.hints && message.id === lastPartnerMessageId && conversation.messages.at(-1)?.id === message.id && (
                    // Plainly, straight after the question: the word in bold, then what it means.
                    // A suggested word, not yet one of the learner's, is in the accent colour and regular weight, and is saved with a tap.
                    <View style={styles.hints}>
                      {message.hints.split("\n").map((line) => {
                        const hint = readHint(line);
                        return hint.suggested ? (
                          <Text key={line} style={styles.hintText} accessibilityRole="button"
                            accessibilityLabel={`Suggested word: ${hint.phrase}, ${hint.meaning}. Tap to save it.`}
                            onPress={() => void safely(() => saveSuggestedHint(message.id, hint.phrase, hint.meaning))}>
                            <Text style={styles.hintSuggested}>{hint.phrase}</Text>{hint.meaning ? `  ${hint.meaning}` : ""}<Text style={styles.hintSave}>  ＋ save</Text>
                          </Text>
                        ) : (
                          <Text key={line} selectable style={styles.hintText} accessibilityLabel={`A word you saved: ${hint.phrase}${hint.meaning ? `, ${hint.meaning}` : ""}`}>
                            <Text style={styles.hintWord}>{hint.phrase}</Text>{hint.meaning ? `  ${hint.meaning}` : ""}
                          </Text>
                        );
                      })}
                    </View>
                  )}
                  {message.role === "assistant" && (
                    <View style={[s.row, { alignItems: "center" }]}>
                      <Button
                        small
                        icon={Volume2}
                        iconColor={c.muted}
                        label="Read message aloud"
                        style={styles.messageAction}
                        onPress={() =>
                          void audio.play(
                            "chat",
                            spokenMessage(message.text, conversation, conversation.messages[0]?.id === message.id),
                            conversation.target,
                          )
                        }
                      />
                      {/* Under the newest of the partner's lines, while it is giving translations:
                          the way to stop them. Where the two languages are written differently
                          it is offered only on a line that has one. */}
                      {message.id === lastPartnerMessageId && translatesReplies(settings)
                        && (!!message.translation || writingSystem(conversation.target) === writingSystem(conversation.native)
                          || spokenInTarget(message.text, conversation.target, conversation.native) !== message.text.trim()) && (
                        <Pressable
                          accessibilityRole="button"
                          hitSlop={8}
                          onPress={() => void mutate((p) => ({
                            ...p, settings: { ...p.settings, translateReplies: { ...p.settings.translateReplies, [settings.target]: false } },
                          })).then(() => report("Translations are off from the next reply. You can turn them back on in this conversation's settings."))
                            .catch((error) => report(error.message))}
                        >
                          <Label muted style={{ fontSize: 13, textDecorationLine: "underline" }}>Turn off translations</Label>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              ))}
              {/* After a batch of a video's questions: what its phrases mean, for the learner to
                  bring the phrases themselves into talking freely. One goes when it is used. */}
              {conversation.video && conversation.recall && conversation.recall.words.length > 0 && (
                <View style={[s.card, { alignSelf: "stretch" }]}>
                  <Text style={s.eyebrow}>Now in your own words</Text>
                  {(() => {
                    const recall = conversation.recall!;
                    const left = recallLeft(conversation);
                    const got = recall.words.filter((word) => recall.found.includes(word.phrase));
                    const update = (change: (item: Conversation) => Conversation) =>
                      void mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id && item.recall ? change(item) : item)) }));
                    return (
                      <>
                        <Label muted>
                          {!left.length ? `You remembered all ${recall.words.length}.`
                            : recall.shown ? "These are the ones still to use. Hide them and have another go."
                            : got.length ? `You remembered ${got.length}. Can you remember any more?`
                            : "Talk about the video and use as many of these as you can remember. Each one goes when you use it."}
                        </Label>
                        {left.length > 0 && (
                          <View style={s.wrap}>
                            {left.map((word) => (
                              <View key={word.phrase} style={styles.pill} accessible
                                accessibilityLabel={recall.shown ? `${word.meaning}: ${word.phrase}` : word.meaning}>
                                <Text style={styles.pillText}>{word.meaning}</Text>
                                {recall.shown && <Text style={styles.pillPhrase}>{word.phrase}</Text>}
                              </View>
                            ))}
                          </View>
                        )}
                        {/* The ones used so far, as they are said, so the learner sees what was counted. */}
                        {got.length > 0 && (
                          <Text selectable style={styles.pillGot} accessibilityLabel={`Used: ${got.map((word) => word.phrase).join(", ")}`}>
                            {`✓ ${got.map((word) => word.phrase).join(" · ")}`}
                          </Text>
                        )}
                        {/* A look at the ones left when no more will come, then away again for another go. */}
                        {left.length > 0 && (
                          <View style={s.wrap}>
                            <Button small onPress={() => update((item) => ({ ...item, recall: { ...item.recall!, shown: !item.recall!.shown } }))}>
                              {recall.shown ? "Hide them and try again" : "Show me the ones left"}
                            </Button>
                          </View>
                        )}
                      </>
                    );
                  })()}
                </View>
              )}
              {/* Where to go from a recall round, at the foot of the conversation: on to the next
                  questions, or another round on phrases from these questions not yet practised. */}
              {conversation.video && conversation.recall && !busy && conversation.messages.at(-1)?.role !== "user" && (
                <View style={s.wrap}>
                  <Button small onPress={() => void safely(moreVideoQuestions)}>
                    {sessionOf(conversation).session + 1 < sessionOf(conversation).sessions ? "More questions" : "New questions"}
                  </Button>
                  {moreToRecall(conversation, contextEntries(data.entries, conversation.id).map((entry) => entry.phrase)) && (
                    <Button small onPress={() => void mutate((previous) => ({ ...previous, conversations: previous.conversations.map((item) => (item.id === conversation.id
                      ? withMoreToRecall(item, contextEntries(previous.entries, item.id).map((entry) => entry.phrase)) : item)) }))}>
                      Practise more words
                    </Button>
                  )}
                </View>
              )}
              {!busy && conversation.roleplay && !conversation.messages.length && (
                <Button small icon={RotateCcw} onPress={() => void safely(() => prepareRoleplayOpening(conversation))}>Retry roleplay</Button>
              )}
              {busy && (
                <View style={s.row}>
                  <ActivityIndicator size="small" color={c.accent} />
                  <Label muted>
                    {conversation.grammar && !conversation.messages.length
                      ? "Preparing lesson…"
                      : "Thinking about your reply…"}
                  </Label>
                </View>
              )}
              {!busy && conversation.messages.at(-1)?.role === "user" && (
                <Button small icon={RotateCcw} onPress={() => void send(true)}>
                  Retry reply
                </Button>
              )}
              {!busy &&
                conversation.grammar &&
                !conversation.messages.length && (
                  <Button
                    small
                    icon={RotateCcw}
                    onPress={() =>
                      void safely(() => prepareGrammarOpening(conversation))
                    }
                  >
                    Retry lesson
                  </Button>
                )}
            </ScrollView>
            <View style={styles.composer}>
              {trial.value?.enabled && !trial.value.subscribed && settings.mode === "api" && <Pressable accessibilityRole="button" accessibilityLabel="View subscription plans" onPress={openPaywall} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingVertical: 6 }}>
                <Text style={{ color: c.accentText, fontFamily: fonts.sans, fontSize: 11, lineHeight: 17 }}>{trial.blocked ? "Your 15 free minutes are complete" : `Free conversation · ${trial.label} left`}</Text>
                <Text style={{ color: c.accentText, fontFamily: fonts.sans, fontSize: 11, lineHeight: 17 }}>View plans</Text>
              </Pressable>}
              {/* What the words being highlighted mean, at once, as a video's saved words are
                  shown while their line is spoken. It goes when the highlight does. */}
              {!!highlight && (
                <Text style={styles.highlightLine} accessibilityLiveRegion="polite" onPress={() => clearHighlight()}
                  accessibilityLabel={highlight.meaning ? `${highlight.text}: ${highlight.meaning}` : highlight.text}>
                  <Text style={styles.hintWord}>{highlight.text}</Text>{"  "}{highlight.meaning ?? "…"}
                </Text>
              )}
              {(busy ||
                ["listening", "speaking", "connecting", "error"].includes(
                  audioState,
                )) && (
                <View style={styles.audioStatus}>
                  <Label muted style={{ fontSize: 12, flex: 1 }}>
                    {status}
                  </Label>
                  {(audioState === "speaking" ||
                    audioState === "listening") && (
                    <Button
                      small
                      icon={Pause}
                      label="Pause audio"
                      style={styles.plainButton}
                      onPress={() => void audio.pause()}
                    />
                  )}
                </View>
              )}
              <View style={styles.composerCard}>
                <Field
                  accessibilityLabel="Message composer"
                  multiline
                  placeholder={
                    conversation.practiceOf && !conversation.messages.length
                      ? "Try a phrase, or ask for a hint…"
                      : conversation.messages.length
                        ? "Reply…"
                        : "Message your partner…"
                  }
                  value={composer}
                  onChangeText={draft}
                  style={styles.composerInput}
                />
                <View style={styles.composerTools}>
                  <Button
                    icon={Languages}
                    disabled={busy}
                    style={styles.translateButton}
                    onPress={() => {
                      if (trial.blocked && settings.mode === "api") { openPaywall(); return; }
                      Keyboard.dismiss();
                      setPanel("translate");
                    }}
                  >
                    Translate
                  </Button>
                  {conversation.grammar && (
                    <Button
                      icon={BookOpen}
                      label="Grammar reminder"
                      disabled={busy}
                      style={styles.lexiconButton}
                      onPress={() => {
                        Keyboard.dismiss();
                        setPanel("grammarReminder");
                      }}
                    />
                  )}
                  {!conversation.grammar && activeContext && dictionaryReady && (
                    <Button
                      icon={BookOpen}
                      label="Saved words for this conversation"
                      disabled={busy}
                      style={styles.lexiconButton}
                      onPress={() => {
                        Keyboard.dismiss();
                        setPanel("lexicon");
                      }}
                    />
                  )}
                  {showSaveConversation && (
                    <Button
                      icon={BookmarkPlus}
                      disabled={busy || (!!account && !contextsReady)}
                      style={styles.saveConversationButton}
                      onPress={() =>
                        void safely(() => openSaveConversationSheet())
                      }
                    >
                      Save
                    </Button>
                  )}
                  <View style={{ flex: 1 }} />
                  <Button
                    icon={
                      audio.owner === "chat" &&
                      (audioState === "listening" ||
                        audioState === "connecting")
                        ? Square
                        : Mic
                    }
                    label="Tutor microphone"
                    disabled={busy}
                    style={styles.micButton}
                    onPress={() => {
                      if (trial.blocked && settings.mode === "api") { openPaywall(); return; }
                      if (
                        audio.owner === "chat" &&
                        (audioState === "listening" ||
                          audioState === "connecting")
                      )
                        void audio.pause();
                      else {
                        spoke.current = true;
                        let base = composerRef.current;
                        void audio.listen(
                          "chat",
                          conversation.target,
                          (text) => draft(`${base}${base ? " " : ""}${text}`),
                          () => {
                            base = composerRef.current;
                          },
                        );
                      }
                    }}
                  />
                  <Button
                    primary
                    icon={ArrowUp}
                    label="Send message"
                    style={styles.sendButton}
                    disabled={
                      (!composer.trim() && !trial.blocked) ||
                      busy ||
                      (!!conversation.practiceOf &&
                        (!contextsReady || !dictionaryReady || !activeContext))
                    }
                    onPress={() => void send()}
                  />
                </View>
              </View>
            </View>
          </>
        ) : tab === "conversations" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <DisplayText style={styles.pageTitle}>Conversations to come back to.</DisplayText>
            <Label muted>
              Revisit the topic, recall your words, and keep the conversation
              going.
            </Label>
            {!account && (
              <Button primary onPress={() => setGuest(false)}>
                Sign in to save conversations
              </Button>
            )}
            {account && !contextsReady && (
              <Label muted>Loading saved conversations…</Label>
            )}
            {contextsReady && !data.savedConversations.length && (
              <Label muted>
                Save a conversation from the chat window to keep it here for
                practice.
              </Label>
            )}
            {byRecentUse(data.savedConversations, data.conversations, data.entries)
              .map((context) => (
                <View key={context.id} style={s.card}>
                  <DisplayText style={s.title}>{context.title}</DisplayText>
                  {!!(context.description || context.summary) && (
                    <Label muted>
                      {context.description || context.summary}
                    </Label>
                  )}
                  <Label muted>
                    {contextEntries(data.entries, context.id).length} saved
                    phrases
                  </Label>
                  <Button onPress={() => openContext(context)}>
                    Open conversation
                  </Button>
                </View>
              ))}
          </ScrollView>
        ) : tab === "home" ? (
          <ScrollView contentContainerStyle={styles.page}>
            {(() => {
              // Streaks and badges are for the language being practised.
              const mine = readings.filter((reading) => reading.language === conversation.target);
              const done = activity.filter((item) => item.language === conversation.target);
              const shadowing = streak(shadowingDays(mine, done), day);
              const talking = streak(conversationDays(days.tallies), day);
              const totals = practiceTotals(mine, done);
              return (
                <TodayScreen
                  pageTitleStyle={styles.pageTitle}
                  account={!!account}
                  shadowing={shadowing}
                  conversation={talking}
                  shadowedMs={shadowingByDay(mine, done)[day] ?? 0}
                  spokenTurns={days.tallies.find((tally) => tally.day === day)?.spokenTurns ?? 0}
                  wordsToday={data.entries.filter((entry) => dayOf(entry.createdAt) === day).length}
                  watchedMs={done.filter((item) => item.kind === "watch" && dayOf(item.createdAt) === day).reduce((sum, item) => sum + item.durationMs, 0)}
                  talkedMs={liveStats.talkTimeByDay[day] ?? 0}
                  allTime={{
                    // Time in conversation in this language, where that is known; otherwise all of it.
                    talkedMs: liveStats.talkTimeByLanguage?.[conversation.target] ?? liveStats.talkTimeMs,
                    shadowedMs: Object.values(shadowingByDay(mine, done)).reduce((sum, ms) => sum + ms, 0),
                    recordings: totals.recordings + mine.length,
                    words: data.entries.length,
                  }}
                  badges={allBadges({
                    shadowingBest: shadowing.best,
                    conversationBest: talking.best,
                    recordings: totals.recordings + mine.length,
                    words: data.entries.length,
                    watchMs: totals.video.watchMs,
                  })}
                  onSignIn={() => setGuest(false)}
                  // The video watched most recently, if there is one; otherwise the list.
                  onShadow={() => {
                    const last = [...done].filter((item) => item.source === "video").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
                    const video = last && allVideos.find((item) => item.youtubeId === last.sourceId && item.lines.length);
                    if (video) void openVideo(video);
                    else changeTab("videos");
                  }}
                  onTalk={() => {
                    const blank = !conversation.messages.length && !conversation.practiceOf && !conversation.grammar && !conversation.roleplay && !conversation.video;
                    if (blank) changeTab("chat");
                    else void safely(() => newChat());
                  }}
                />
              );
            })()}
          </ScrollView>
        ) : tab === "videos" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <VideosScreen
              videos={videos.videos.filter((item) => !myVideos.some((mine) => mine.youtubeId === item.youtubeId))}
              mine={myVideos}
              onAddLink={async (link) => {
                const found = youtubeId(link);
                if (!found) throw new Error("That does not look like a YouTube link. Copy it from the video's Share button.");
                if (allVideos.some((item) => item.youtubeId === found)) throw new Error("You already have this video.");
                if (addedToday(ownVideos) >= linksPerDay) throw new Error(`You have added ${linksPerDay} videos today. You can add more tomorrow.`);
                await saveMyVideo(account?.uid, savedFromLink(found, await videoDetails(found), conversation.target));
              }}
              onRemoveMine={(video) => removeMyVideo(account?.uid, video.id)
                .then(() => report(`Removed “${video.title}” from your videos.`))
                .catch((error) => report(error.message ?? "The video could not be removed."))}
              ready={videos.ready}
              failed={videos.failed}
              account={!!account}
              language={conversation.target}
              pageTitleStyle={styles.pageTitle}
              onSignIn={() => setGuest(false)}
              onOpen={(video) => void openVideo(video)}
              onDelete={admin ? (video) =>
                removeVideo(account?.uid, video.language, video.id)
                  .then(() => report(`Deleted “${video.title}”.`))
                  .catch((error) => report(error.message ?? "The video could not be deleted."))
                : undefined}
            />
          </ScrollView>
        ) : tab === "issues" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <IssuesScreen
              issues={issuesFor(issues.issues, conversation.target)}
              ready={issues.ready}
              account={!!account}
              language={conversation.target}
              pageTitleStyle={styles.pageTitle}
              onSignIn={() => setGuest(false)}
              onAdd={() => setIssueSheet("new")}
              onOpen={setIssueSheet}
            />
          </ScrollView>
        ) : tab === "roleplay" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <RoleplayScreen language={conversation.target} account={!!account} busy={busy}
              onSignIn={() => setGuest(false)} onStart={(scenario) => void safely(() => startRoleplay(scenario))} />
          </ScrollView>
        ) : tab === "grammar" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <GrammarScreen
              language={conversation.target}
              topics={grammarTopics}
              ready={grammarReady}
              account={!!account}
              onSignIn={() => setGuest(false)}
              onStart={(topic) => void safely(() => startGrammar(topic))}
            />
          </ScrollView>
        ) : tab === "stats" ? (
          <ScrollView contentContainerStyle={styles.page}>
            <Text style={s.eyebrow}>Your practice</Text>
            <DisplayText style={styles.pageTitle}>My stats.</DisplayText>
            <Label muted>
              See your speaking rhythm by day, week and month. Daily history is
              recorded from this version onward.
            </Label>
            <LevelCard readings={readings.filter((reading) => reading.language === conversation.target)} />
            <TalkTimeOverview stats={liveStats} today={day} language={conversation.target}
              onAssignEarlier={() => void mutate((previous) => ({ ...previous, stats: assignEarlierTalkTime(previous.stats, conversation.target) }))
                .then(() => report(`Earlier talk time now counts as ${languageName(conversation.target)}.`))
                .catch((error) => report(error.message))} />
            <PracticeOverview
              readings={readings.filter((reading) => reading.language === conversation.target)}
              activity={activity.filter((item) => item.language === conversation.target)}
            />
            <View style={styles.statsList}>
              <View style={[s.card, styles.statCard]}>
                <View style={styles.statIcon}>
                  <BookOpen color={c.accent} size={22} strokeWidth={1.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statValue}>
                    {dictionaryReady ? data.entries.length : "…"}
                  </Text>
                  <Label muted>
                    Saved {data.entries.length === 1 ? "word" : "words"}
                  </Label>
                </View>
              </View>
              <View style={[s.card, styles.statCard]}>
                <View style={styles.statIcon}>
                  <MessagesSquare
                    color={c.accent}
                    size={22}
                    strokeWidth={1.8}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statValue}>
                    {contextsReady ? data.savedConversations.length : "…"}
                  </Text>
                  <Label muted>
                    Saved{" "}
                    {data.savedConversations.length === 1
                      ? "conversation"
                      : "conversations"}
                  </Label>
                </View>
              </View>
            </View>
          </ScrollView>
        ) : tab === "dictionary" ? (
          <ScrollView
            contentContainerStyle={[styles.page, styles.dictionaryPage]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[s.row, { justifyContent: "space-between" }]}>
              <Text style={s.eyebrow}>Collected by you</Text>
              <Button
                small
                icon={RotateCcw}
                onPress={() => {
                  setReviewContextId(null);
                  changeTab("practice");
                }}
              >
                Practice
              </Button>
            </View>
            <DisplayText style={styles.pageTitle}>Words worth keeping.</DisplayText>
            <Label muted>
              {dictionaryReady
                ? `${data.entries.length} saved ${data.entries.length === 1 ? "phrase" : "phrases"} · ${account ? "saved in Firebase" : "sign in to save"}`
                : "Loading saved phrases…"}
            </Label>
            {settings.mode === "api" && dictionaryReady && (bulkReview || unreviewed(data.entries).length > 0) && (
              <View style={[s.card, { padding: 12, gap: 8, borderRadius: 14 }]}>
                {bulkReview ? (
                  <View style={s.row}>
                    <ActivityIndicator size="small" color={c.accent} />
                    <Label style={{ flex: 1 }}>
                      Checked {bulkReview.done} of {bulkReview.total}
                      {bulkReview.found ? ` · ${bulkReview.found} could be more natural` : ""}
                    </Label>
                    <Button small onPress={() => { stopBulkReview.current = true; }}>Stop</Button>
                  </View>
                ) : (
                  <>
                    <Label>
                      {unreviewed(data.entries).length} of your phrases {unreviewed(data.entries).length === 1 ? "hasn’t" : "haven’t"} been checked for natural wording.
                    </Label>
                    <Button small onPress={() => void reviewDictionary()}>Check them now</Button>
                  </>
                )}
              </View>
            )}
            {settings.mode === "api" && dictionaryReady && (bulkTagging || untagged(data.entries).length > 0) && (
              <View style={[s.card, { padding: 12, gap: 8, borderRadius: 14 }]}>
                {bulkTagging ? (
                  <View style={s.row}>
                    <ActivityIndicator size="small" color={c.accent} />
                    <Label style={{ flex: 1 }}>Tagged {bulkTagging.done} of {bulkTagging.total}</Label>
                    <Button small onPress={() => { stopBulkTagging.current = true; }}>Stop</Button>
                  </View>
                ) : (
                  <>
                    <Label>
                      {untagged(data.entries).length} of your words {untagged(data.entries).length === 1 ? "has" : "have"} no tags yet: noun, verb, phrase and so on.
                    </Label>
                    <Button small onPress={() => void tagDictionary()}>Tag them now</Button>
                  </>
                )}
              </View>
            )}
            {/* The dictionary as a list of words, or by the themes the words belong to. */}
            <View style={s.wrap}>
              <Button small primary={dictionaryView === "words"} onPress={() => setDictionaryView("words")}>Words</Button>
              <Button small primary={dictionaryView === "themes"} onPress={() => setDictionaryView("themes")}>Themes</Button>
              {!!themeFilter && dictionaryView === "words" && (
                <Button small onPress={() => setThemeFilter("")}>{`${themeFilter} ✕`}</Button>
              )}
            </View>
            {!!theming && (
              <View style={[s.row, { alignItems: "center" }]}>
                <ActivityIndicator size="small" color={c.accent} />
                <Label muted style={{ flex: 1 }}>Finding themes: {theming.done} of {theming.total} words</Label>
              </View>
            )}
            {dictionaryView === "themes" && (
              <View style={{ gap: 10 }}>
                <Label muted>Words that belong together, from all your conversations. Tap a theme to see its words.</Label>
                {themeCounts(data.entries, data.settings.themes).map(({ theme, count }) => (
                  <Pressable key={theme} accessibilityRole="button" accessibilityLabel={`${theme}, ${count} words`}
                    onPress={() => { setThemeFilter(theme); setDictionaryView("words"); }}
                    style={({ pressed }) => [styles.themeRow, pressed && { opacity: 0.65 }]}>
                    <Text style={styles.themeName}>{theme}</Text>
                    <Label muted>{count ? `${count} ${count === 1 ? "word" : "words"}` : "no words yet"}</Label>
                  </Pressable>
                ))}
                {!themeCounts(data.entries, data.settings.themes).length && !theming && (
                  <Label muted>No themes yet. They are found from the words you save.</Label>
                )}
                {/* A theme of the learner's own. Words reach it when the themes are found again. */}
                <View style={s.row}>
                  <Field accessibilityLabel="A theme of your own" placeholder="Add a theme of your own…" value={newTheme} onChangeText={setNewTheme}
                    style={{ flex: 1, minHeight: 44, paddingVertical: 10, lineHeight: 22 }} />
                  <Button small disabled={!themeName(newTheme) || (data.settings.themes ?? []).length >= 60} onPress={() => {
                    const name = themeName(newTheme);
                    setNewTheme("");
                    void mutate((previous) => ({ ...previous, settings: { ...previous.settings, themes: [...new Set([...(previous.settings.themes ?? []), name])].slice(0, 60) } }));
                  }}>Add</Button>
                </View>
                {settings.mode === "api" && data.entries.length > 0 && (
                  <View style={{ gap: 6 }}>
                    <Button small disabled={!!theming} onPress={() => void runThemes(true)}>Find themes again</Button>
                    <Label muted style={{ fontSize: 13 }}>Goes through every word afresh. Do this after adding a theme of your own, so that words are put into it.</Label>
                  </View>
                )}
              </View>
            )}
            {dictionaryView === "words" && (<>
            {/* Narrow the list to one kind of word. Only kinds you have are offered. */}
            {wordTypesIn(data.entries).length > 0 && (
              <View style={s.wrap}>
                {wordTypesIn(data.entries).map(({ tag, count }) => (
                  <Button key={tag} small primary={tagFilter === tag}
                    onPress={() => setTagFilter(tagFilter === tag ? "" : tag)}>{`${tag} ${count}`}</Button>
                ))}
              </View>
            )}
            <View style={s.row}>
              <Search color={c.muted} size={20} />
              <Field
                accessibilityLabel="Search dictionary"
                placeholder="Find a word or meaning…"
                value={search}
                onChangeText={setSearch}
                style={{ flex: 1, minHeight: 44, paddingVertical: 10, lineHeight: 22 }}
              />
            </View>
            {!account && (
              <Button primary onPress={() => setGuest(false)}>
                Sign in to save words
              </Button>
            )}
            {dictionaryReady && !filtered.length && (
              <View style={s.card}>
                <BookOpen color={c.accent} size={32} />
                <Text style={s.title}>
                  {data.entries.length
                    ? "No matching phrases"
                    : "A dictionary that sounds like you."}
                </Text>
                <Label muted>
                  {data.entries.length
                    ? "Try another word or meaning."
                    : "Select a phrase from either side of your conversation, or save a translation. Only your choices belong here."}
                </Label>
                <Button onPress={() => changeTab("chat")}>
                  Back to conversation
                </Button>
              </View>
            )}
            {filtered.map((entry) => (
              <DictionaryEntryCard
                key={entry.id}
                entry={entry}
                contexts={data.savedConversations.filter((context) =>
                  entry.conversationIds.includes(context.id),
                )}
                onPronounce={() => void audio.play("chat", entry.phrase, entry.target)}
                onEdit={() => {
                  setEditingEntry({ ...entry });
                  setDeleteId("");
                }}
                onContext={setContextSheet}
                onSuggestion={(accept) => void safely(() => settleSuggestion(entry, accept))}
              />
            ))}
            </>)}
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.page}>
            <Text style={s.eyebrow}>Make it yours</Text>
            <DisplayText style={styles.pageTitle}>A little practice.</DisplayText>
            {!!reviewContextId && (
              <Label>
                {
                  data.savedConversations.find(
                    (context) => context.id === reviewContextId,
                  )?.title
                }
              </Label>
            )}
            <Label muted>
              {due.length} due today · {upcoming.length} coming up
            </Label>
            {!dictionaryReady ? (
              <Label muted>Loading saved phrases…</Label>
            ) : practice ? (
              <>
                <View
                  style={[
                    s.card,
                    {
                      minHeight: 300,
                      justifyContent: "center",
                      alignItems: "center",
                      paddingVertical: 32,
                    },
                  ]}
                >
                  <Text style={s.eyebrow}>
                    {preview
                      ? "Preview · schedule stays unchanged"
                      : `Recall in ${languageName(practice.target)}`}
                  </Text>
                  <Text
                    style={{
                      color: c.ink,
                      textAlign: "center",
                      fontSize: 27,
                      lineHeight: 37,
                      marginVertical: 18,
                    }}
                  >
                    {practice.meaning}
                  </Text>
                  <Label muted>Say it aloud, or recall it in your head.</Label>
                  {reveal ? (
                    <>
                      <View
                        style={{
                          width: 45,
                          height: 1,
                          backgroundColor: c.line,
                          margin: 14,
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 24,
                          color: c.accentText,
                          textAlign: "center",
                        }}
                      >
                        {practice.phrase}
                      </Text>
                      <EntryExample entry={practice} />
                      <Button
                        small
                        icon={Volume2}
                        onPress={() =>
                          void audio.play(
                            "chat",
                            practice.phrase,
                            practice.target,
                          )
                        }
                      >
                        Hear it
                      </Button>
                    </>
                  ) : (
                    <Button primary onPress={() => setReveal(true)}>
                      Reveal answer
                    </Button>
                  )}
                </View>
                {reveal &&
                  (preview ? (
                    <Button
                      onPress={() => {
                        setPreviewIndex((i) => i + 1);
                        setReveal(false);
                      }}
                    >
                      Next preview
                    </Button>
                  ) : (
                    <>
                      <Label muted style={{ textAlign: "center" }}>
                        How did that feel?
                      </Label>
                      <View style={[s.wrap, { justifyContent: "center" }]}>
                        {(["again", "hard", "good", "easy"] as Grade[]).map(
                          (grade) => (
                            <Button
                              key={grade}
                              disabled={busy}
                              primary={grade === "good"}
                              onPress={() =>
                                void safely(async () => {
                                  await mutate((p) => ({
                                    ...p,
                                    entries: p.entries.map((e) =>
                                      e.id === practice.id
                                        ? review(e, grade)
                                        : e,
                                    ),
                                  }));
                                  setReveal(false);
                                  report(
                                    `Review saved · next practice ${review(practice, grade).due}.`,
                                  );
                                })
                              }
                            >{`${grade[0].toUpperCase()}${grade.slice(1)} · ${review(practice, grade).interval}d`}</Button>
                          ),
                        )}
                      </View>
                    </>
                  ))}
                {preview && (
                  <Button
                    onPress={() => {
                      setPreview(false);
                      setReveal(false);
                    }}
                  >
                    Back to today
                  </Button>
                )}
              </>
            ) : (
              <View
                style={[s.card, { alignItems: "center", paddingVertical: 40 }]}
              >
                <View style={styles.largeIcon}>
                  <Check size={38} color={c.accent} />
                </View>
                <Text style={s.title}>
                  {reviewEntries.length
                    ? "You’re all caught up."
                    : "Tomorrow starts with a phrase."}
                </Text>
                <Label muted style={{ textAlign: "center" }}>
                  {reviewEntries.length
                    ? "New phrases arrive the next local calendar day. A few minutes is all it takes to keep them close."
                    : "Save something useful in your conversation today. It will be ready for recall tomorrow."}
                </Label>
                {reviewEntries.length > 0 ? (
                  <Button
                    onPress={() => {
                      setPreview(true);
                      setReveal(false);
                    }}
                  >
                    Preview saved phrases
                  </Button>
                ) : (
                  <Button onPress={() => changeTab("chat")}>
                    Find your first phrase
                  </Button>
                )}
              </View>
            )}
          </ScrollView>
        )}
        {!!notice && !panel && !selection && !editingEntry && !contextSheet && (
          <View style={styles.notice}>
            <Label style={{ flex: 1, fontSize: 12 }}>{notice}</Label>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss notice"
              onPress={() => setNotice("")}
            >
              <X color={c.accent} size={18} />
            </Pressable>
          </View>
        )}
        {issueSheet && (
          <IssueSheet
            issue={issueSheet === "new" ? undefined : issueSheet}
            native={conversation.native}
            onClose={() => setIssueSheet(null)}
            onSave={(text) => issues.save(
              issueSheet === "new" ? newIssue(text, conversation.native, conversation.target) : editIssue(issueSheet, text),
            )}
            onDelete={issueSheet === "new" ? undefined : () => issues.remove(issueSheet.id)}
          />
        )}
        {drawerOpen && (
          <NavigationDrawer
            conversations={data.conversations}
            savedConversationIds={data.savedConversations.map(
              (context) => context.id,
            )}
            activeConversationId={tab === "chat" ? conversation.id : undefined}
            dictionarySelected={tab === "dictionary"}
            conversationsSelected={tab === "conversations"}
            roleplaySelected={tab === "roleplay"}
            grammarSelected={tab === "grammar"}
            statsSelected={tab === "stats"}
            issuesSelected={tab === "issues"}
            onIssues={() => changeTab("issues")}
            homeSelected={tab === "home"}
            onHome={() => changeTab("home")}
            videosSelected={tab === "videos"}
            onVideos={() => changeTab("videos")}
            savedDataStatus={savedDataStatus}
            onClose={() => setDrawerOpen(false)}
            onNewChat={() => void safely(() => newChat())}
            onDictionary={() => changeTab("dictionary")}
            onSavedConversations={() => changeTab("conversations")}
            onRoleplay={() => changeTab("roleplay")}
            onGrammar={() => changeTab("grammar")}
            onStats={() => changeTab("stats")}
            onConversation={(id) => void safely(() => openConversation(id))}
          />
        )}
        {panel === "conversation" && (
          <Sheet title="This conversation" onClose={() => setPanel(null)}>
            {activeContext && (
              <Button
                icon={BookmarkPlus}
                disabled={!account || !contextsReady}
                onPress={() => {
                  openContext(activeContext);
                  setPanel(null);
                }}
              >
                Conversation details & saved words
              </Button>
            )}
            {!account && (
              <Button primary onPress={() => setGuest(false)}>
                Sign in to save conversations
              </Button>
            )}
            <Button icon={Settings2} onPress={() => setPanel("account")}>
              App settings
            </Button>
          </Sheet>
        )}
        {sheetContext && !rehearsal && !liveReading && (
          <SavedConversationSheet
            key={sheetContext.id}
            context={sheetContext}
            entries={data.entries}
            video={allVideos.find((item) => videoContextId(item.youtubeId) === sheetContext.id)}
            isNew={sheetIsNew}
            summaryLanguage={sheetSummaryLanguage ?? sheetContext.native}
            canSummarize={!!sheetSource && settings.mode === "api"}
            lastMessageId={sheetSource?.messages.at(-1)?.id}
            onClose={() => {
              void audio.stop();
              setContextSheet(null);
            }}
            onSave={async (value) => {
              await saveContext(value);
              outlineIfMissing(value);
            }}
            scriptStep={scriptBusy?.id === sheetContext.id ? scriptBusy.step : null}
            chatMovedOn={!!sheetContext.outline && !!sheetSource && sheetSource.messages.at(-1)?.id !== sheetContext.outlineSourceMessageId}
            onOutline={settings.mode === "api" && (sheetSource || sheetContext.outline) ? (change) => scriptWork(sheetContext, "outline", change) : undefined}
            canRestart={!!sheetSource}
            onPractise={(script) => setRehearsal({ script, record: false, contextId: sheetContext.id })}
            onRecord={(script) => setRehearsal({ script, record: true, contextId: sheetContext.id })}
            onRead={(script) => setLiveReading({ kind: "lesson", id: sheetContext.id, title: sheetContext.title, language: sheetContext.target, script })}
            onTranslate={settings.mode === "api" ? (text, sentence) =>
              translate(text, sheetContext.target, sheetContext.native,
                // The sentence it came from tells the translator which meaning is wanted.
                [{ id: "script", role: "assistant", text: sentence, final: true, createdAt: new Date().toISOString() }],
                { ...settings, native: sheetContext.native, target: sheetContext.target }) : undefined}
            onScript={settings.mode === "api" ? () => scriptWork(sheetContext, "script") : undefined}
            onSummarize={(previous) =>
              summarizeConversation(
                sheetSource!.messages,
                {
                  ...settings,
                  native: sheetSummaryLanguage ?? sheetContext.native,
                  target: sheetContext.target,
                },
                previous,
              )
            }
            onPractice={() => repeatConversation(sheetContext)}
            onReview={() => {
              setContextSheet(null);
              setReviewContextId(sheetContext.id);
              changeTab("practice");
              setPreview(true);
              setPreviewIndex(0);
            }}
            onOriginal={
              data.conversations.some((chat) => chat.id === sheetContext.id)
                ? () => {
                    setContextSheet(null);
                    void safely(() => openConversation(sheetContext.id));
                  }
                : undefined
            }
            onLink={(entry) =>
              mutate((previous) => ({
                ...previous,
                entries: previous.entries.map((old) =>
                  old.id === entry.id ? linkEntry(old, sheetContext.id) : old,
                ),
              }))
            }
          />
        )}
        {panel === "translate" && (
          <TranslateSheet
            conversation={conversation}
            settings={settings}
            onClose={() => void close()}
            onInsert={(text) => {
              draft(
                `${composerRef.current}${composerRef.current ? " " : ""}${text}`,
              );
              void close();
            }}
            onSave={save}
            report={report}
            audioState={audioState}
          />
        )}
        {choosingWords && tab === "chat" && (() => {
          const topics = recallTopics(data.savedConversations, data.conversations, data.entries, conversation);
          const choice = (topic: (typeof topics)[number]) => ({ key: topic.key, name: topic.name, words: topic.words.length });
          return (
            <RecallChooser
              chat={conversation}
              lessons={topics.filter((topic) => topic.kind === "lesson").map(choice)}
              themes={topics.filter((topic) => topic.kind === "theme").map(choice)}
              wordsFor={(key) => wordsForKey(data.entries, key, conversation)}
              onAdd={(words, from) => void updateChat((item) => withWordsToRecall(item, words, from))}
              onClose={() => setChoosingWords(false)}
            />
          );
        })()}
        {panel === "lexicon" && activeContext && (
          <ConversationLexiconSheet
            title={activeContext.title}
            words={lessonWords(activeContext.id)}
            onClose={() => setPanel(null)}
          />
        )}
        {panel === "grammarReminder" && conversation.grammar && (
          <GrammarReminderSheet
            grammar={conversation.grammar}
            onClose={() => setPanel(null)}
          />
        )}
        {selection && (
          <SelectionSheet
            message={selection.message}
            range={selection.range}
            conversation={conversation}
            settings={settings}
            onClose={() => void close()}
            onSave={save}
            report={report}
            onCorrect={(text) =>
              updateConversation(
                conversation.messages.map((m) =>
                  m.id === selection.message.id ? { ...m, text } : m,
                ),
              )
            }
          />
        )}
        {panel === "feedback" && <FeedbackSheet native={settings.native} target={settings.target} screen={tab}
          draft={feedbackDraft} onDraft={setFeedbackDraft} language={feedbackLanguage} onLanguage={setFeedbackLanguage} onClose={() => setPanel(null)} />}
        {panel === "settings" && (
          <SettingsPage
            title="Languages"
            subtitle="Changes start a new conversation; history keeps its original languages."
            onClose={() => setPanel(null)}
            onBack={() => setPanel("account")}
          >
            {(["native", "target"] as const).map((kind) => (
              <SettingsSection key={kind} title={kind === "native" ? "I think in" : "I’m practising"}>
                <View style={[s.wrap, { paddingTop: 8 }]}>
                  {languages.map((language) => (
                    <Button
                      key={language.code}
                      small
                      primary={languageChoice[kind] === language.code}
                      disabled={busy}
                      onPress={() => setLanguageChoice((choice) => ({ ...choice, [kind]: language.code }))}
                    >
                      {language.name}
                    </Button>
                  ))}
                </View>
              </SettingsSection>
            ))}
            <Button
              primary
              disabled={busy || languageChoice.native === languageChoice.target}
              onPress={() => void safely(async () => {
                preserveTranscriptPosition.current = false;
                await audio.stop();
                await mutate((previous) => startLanguageConversation(previous, languageChoice.native, languageChoice.target));
                draft("");
                setPanel(null);
                setTab("chat");
              })}
            >
              Start with these languages
            </Button>
            {languageChoice.native === languageChoice.target && (
              <Label muted>Choose a different language to practise.</Label>
            )}
            <Label muted>
              Speech uses the app microphone and the selected language. Some
              devices send speech to Apple or Google recognition services. Saved
              words and reviews need an internet connection; speech availability
              varies by device.
            </Label>
          </SettingsPage>
        )}
        {panel === "account" && (
          <SettingsScreen
            email={account?.email ?? undefined}
            nativeLanguage={languageName(data.settings.native)}
            targetLanguage={languageName(data.settings.target)}
            targetLanguageCode={data.settings.target}
            autoSpeak={data.settings.autoSpeak}
            entryCount={data.entries.length}
            conversationCount={data.savedConversations.length}
            dictionaryConnected={dictionaryConnected}
            busy={busy}
            notice={notice}
            localTest={!!emulatorHost}
            subscriptionLabel={trial.value?.subscribed ? "Plus" : trial.value?.enabled ? `${trial.label} free` : "Coming soon"}
            onSubscription={openPaywall}
            onClose={() => setPanel(null)}
            onFeedback={openFeedback}
            googleLinked={account?.providerData.some((item) => item.providerId === "google.com")}
            onGoogle={googleSignInConfigured ? () => void safely(signInWithGoogle, "Google sign-in is linked to your account.") : undefined}
            onLanguages={() => {
              setLanguageChoice({ native: data.settings.native, target: data.settings.target });
              setPanel("settings");
            }}
            onAutoSpeak={(value) => void safely(() => mutate((p) => ({
              ...p, settings: { ...p.settings, autoSpeak: value },
            })))}
            level={data.settings.level?.[settings.target]}
            onLevel={(level) => void safely(() => mutate((p) => {
              const { [settings.target]: old, ...others } = p.settings.level ?? {};
              return { ...p, settings: { ...p.settings, level: level ? { ...others, [settings.target]: level } : others } };
            }))}
            speaker={data.settings.speaker}
            onSpeaker={(speaker) => void safely(() => mutate((p) => {
              const { speaker: old, ...rest } = p.settings;
              return { ...p, settings: speaker ? { ...rest, speaker } : rest };
            }))}
            grammarHelp={data.settings.grammarHelp !== false}
            onGrammarHelp={(value) => void safely(() => mutate((p) => ({ ...p, settings: { ...p.settings, grammarHelp: value } })))}
            translateReplies={translatesReplies(settings)}
            onTranslateReplies={(value) => void safely(() => mutate((p) => ({
              ...p, settings: { ...p.settings, translateReplies: { ...p.settings.translateReplies, [settings.target]: value } },
            })))}
            onSignOut={() => void safely(async () => {
              await audio.stop();
              await signOut();
            })}
            onSignIn={() => setGuest(false)}
          />
        )}
        {paywallOpen && <PaywallScreen uid={account?.uid} access={trial.value ?? inactiveAccess}
          onClose={() => { setPaywallDismissed(true); setPaywallOpen(false); }}
          onUnlocked={() => { setPaywallOpen(false); setPaywallDismissed(false); void trial.refresh(); }} />}
        {editingEntry && (
          <Sheet title="Your phrase" onClose={() => setEditingEntry(null)}>
            <Label muted>
              {languageName(editingEntry.target)} →{" "}
              {languageName(editingEntry.native)}
            </Label>
            <Field
              accessibilityLabel="Edit phrase"
              placeholder="Word or phrase"
              value={editingEntry.phrase}
              onChangeText={(phrase) =>
                setEditingEntry({ ...editingEntry, phrase })
              }
              multiline
            />
            <Field
              accessibilityLabel="Edit translation"
              placeholder="Translation"
              value={editingEntry.meaning}
              onChangeText={(meaning) =>
                setEditingEntry({ ...editingEntry, meaning })
              }
              multiline
            />
            {editingEntry.example ? (
              <View style={{ gap: 10 }}>
                <Label muted>EXAMPLE</Label>
                <Field
                  accessibilityLabel="Edit example"
                  placeholder="Short example"
                  multiline
                  maxLength={600}
                  value={editingEntry.example.text}
                  onChangeText={(text) =>
                    setEditingEntry({
                      ...editingEntry,
                      example: { ...editingEntry.example!, text },
                    })
                  }
                />
                <Field
                  accessibilityLabel="Edit example translation"
                  placeholder="Example translation"
                  multiline
                  maxLength={2000}
                  value={editingEntry.example.translation}
                  onChangeText={(translation) =>
                    setEditingEntry({
                      ...editingEntry,
                      example: { ...editingEntry.example!, translation },
                    })
                  }
                />
                <Button
                  small
                  disabled={busy}
                  onPress={() => {
                    const { example, ...entry } = editingEntry;
                    setEditingEntry(entry);
                  }}
                >
                  Remove example
                </Button>
              </View>
            ) : (
              <Button
                small
                onPress={() =>
                  setEditingEntry({
                    ...editingEntry,
                    example: { text: "", translation: "" },
                  })
                }
              >
                Add example
              </Button>
            )}
            <Button
              primary
              disabled={
                busy ||
                !editingEntry.phrase.trim() ||
                !editingEntry.meaning.trim() ||
                (!!editingEntry.example &&
                  (!editingEntry.example.text.trim() ||
                    !editingEntry.example.translation.trim()))
              }
              onPress={() =>
                void safely(async () => {
                  await mutate((p) => {
                    if (
                      p.entries.some(
                        (e) =>
                          e.id !== editingEntry.id &&
                          duplicateKey(e) === duplicateKey(editingEntry),
                      )
                    )
                      throw new Error(
                        "That phrase is already in your dictionary.",
                      );
                    const old = p.entries.find(
                      (e) => e.id === editingEntry.id,
                    )!;
                    const changed = old.phrase !== editingEntry.phrase;
                    return {
                      ...p,
                      entries: p.entries.map((e) =>
                        e.id === editingEntry.id
                          ? {
                              ...editingEntry,
                              ...(changed
                                ? { start: undefined, end: undefined }
                                : {}),
                            }
                          : e,
                      ),
                    };
                  });
                  setEditingEntry(null);
                }, "Dictionary updated.")
              }
            >
              Save changes
            </Button>
            <Button
              danger
              icon={Trash2}
              disabled={busy}
              onPress={() => {
                if (deleteId !== editingEntry.id) setDeleteId(editingEntry.id);
                else
                  void safely(async () => {
                    await mutate((p) => ({
                      ...p,
                      entries: p.entries.filter(
                        (e) => e.id !== editingEntry.id,
                      ),
                    }));
                    setEditingEntry(null);
                  }, "Phrase deleted.");
              }}
            >
              {deleteId === editingEntry.id
                ? "Confirm delete phrase"
                : "Delete phrase"}
            </Button>
            {!!notice && <Label>{notice}</Label>}
          </Sheet>
        )}
      </KeyboardAvoidingView>
      {/* Practice covers the whole app. The saved conversation's sheet steps aside
          while it is open and comes back when it closes. */}
      {watching && watchingNow && (
        <VideoScreen
          video={watchingNow}
          // Only the learner's own videos can be given a transcript from here.
          onTranscript={ownVideos.some((item) => item.id === watching.id) ? (result) => {
            const own = ownVideos.find((item) => item.id === watching.id);
            if (!own || own.lines.length) return;
            const { note: _old, ...kept } = own;
            const next: Video = "lines" in result ? { ...kept, lines: result.lines, status: "ready" } : { ...kept, status: "none", note: result.note.slice(0, 200) };
            void saveMyVideo(account?.uid, next)
              .then(() => { if (next.status === "none") void requestTranscript(account?.uid, next); })
              .catch((error) => report(error.message ?? "The subtitles could not be saved."));
          } : undefined}
          conversation={conversation}
          settings={settings}
          saved={videoPhrases}
          meanings={videoMeanings}
          onSave={(entry) => saveFromVideo(entry, watching)}
          discussed={data.conversations.some((item) => item.id === videoContextId(watching.youtubeId) && item.messages.length > 0)}
          onDiscuss={() => void safely(() => discussVideo(watching))}
          onRecorded={(durationMs) => void logActivity(account?.uid, {
            kind: "recording", source: "video", sourceId: watching.youtubeId, title: watching.title.slice(0, 200), language: watching.language, durationMs,
          }).catch(notLogged("recording"))}
          onRead={() => setLiveReading({ kind: "video", video: watching, saved: videoPhrases })}
          onWatched={(durationMs) => void logActivity(account?.uid, {
            kind: "watch", source: "video", sourceId: watching.youtubeId, title: watching.title.slice(0, 200), language: watching.language, durationMs,
          }).catch(notLogged("watching time"))}
          report={report}
          onClose={() => setWatching(null)}
        />
      )}
      {rehearsal && (() => {
        const shared = {
          script: rehearsal.script,
          meanings: rehearsalMeanings,
          onMissing: rehearsal.contextId && settings.mode === "api" ? (missing: { text: string; sentence: string }[]) => findMeanings(rehearsal.script, rehearsal.contextId!, missing) : undefined,
          onRests: settings.mode === "api" ? (missing: { start: string; rest: string }[]) => findRests(missing, conversation.native, conversation.target) : undefined,
          speed: data.settings.readingSpeed ?? defaultReadingSpeed,
          onSpeed: (readingSpeed: number) => void mutate((p) => ({ ...p, settings: { ...p.settings, readingSpeed } })).catch((error) => report(error.message)),
          onClose: () => setRehearsal(null),
        };
        if (!rehearsal.record) return <PracticeScreen {...shared} />;
        // A take is logged against the lesson or the video whose text was read.
        const lesson = data.savedConversations.find((item) => item.id === rehearsal.contextId);
        const read = lesson
          ? { source: "lesson" as const, sourceId: lesson.id, title: lesson.title, language: lesson.target }
          : watching
            ? { source: "video" as const, sourceId: watching.youtubeId, title: watching.title.slice(0, 200), language: watching.language }
            : undefined;
        return <RecordScreen {...shared} onRecorded={(durationMs) => { if (read) void logActivity(account?.uid, { kind: "recording", ...read, durationMs }).catch(notLogged("recording")); }} />;
      })()}
      {liveReading && (
        <ReadingScreen
          source={liveReading}
          speed={data.settings.readingSpeed ?? defaultReadingSpeed}
          meanings={rehearsalMeanings}
          earlier={readings.filter((reading) => reading.language === (liveReading.kind === "video" ? liveReading.video.language : liveReading.language))}
          onMissing={liveReading.kind === "lesson" && settings.mode === "api"
            ? (missing) => findMeanings(liveReading.script, liveReading.id, missing) : undefined}
          onRests={settings.mode === "api" ? (missing) => findRests(missing, conversation.native, conversation.target) : undefined}
          onSpeed={(readingSpeed) => void mutate((p) => ({ ...p, settings: { ...p.settings, readingSpeed } })).catch((error) => report(error.message))}
          onSave={(reading) => saveReading(account?.uid ?? "", { ...reading, id: id(), createdAt: new Date().toISOString() })}
          onClose={() => setLiveReading(null)}
        />
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg },
  frame: {
    flex: 1,
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    backgroundColor: c.bg,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    padding: 30,
    backgroundColor: c.bg,
  },
  transcript: {
    gap: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 28,
  },
  emptyChat: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 65,
  },
  greeting: {
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 39,
    textAlign: "center",
    letterSpacing: -0.8,
    color: c.ink,
  },
  message: { width: "100%", alignSelf: "flex-start", gap: 5 },
  userMessage: {
    width: Platform.OS === "web" ? "auto" : "88%",
    maxWidth: "88%",
    alignSelf: "flex-end",
  },
  userBubble: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: c.bubble,
    borderRadius: 22,
  },
  messageAction: {
    alignSelf: "flex-start",
    minHeight: 36,
    width: 36,
    paddingHorizontal: 7,
    paddingVertical: 8,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  composer: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 10,
    backgroundColor: c.bg,
  },
  composerCard: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 27,
    backgroundColor: c.paper,
    padding: 9,
    boxShadow: `0px 2px 10px ${c.shadow}0A`,
  },
  composerInput: {
    minHeight: 54,
    maxHeight: 150,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
    borderWidth: 0,
    backgroundColor: "transparent",
    fontSize: 17,
    lineHeight: 25,
    ...(Platform.OS === "web" ? { outlineStyle: "none" as any } : {}),
  },
  composerTools: { flexDirection: "row", alignItems: "center", gap: 3 },
  translateButton: {
    minHeight: 44,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderWidth: 0,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  lexiconButton: {
    width: 42,
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 0,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  saveConversationButton: {
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 0,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  modelButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    minHeight: 44,
    maxWidth: 88,
    paddingHorizontal: 5,
  },
  modelText: {
    flexShrink: 1,
    fontFamily: fonts.sans,
    color: c.muted,
    fontSize: 13,
  },
  micButton: {
    width: 40,
    minHeight: 44,
    paddingHorizontal: 8,
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  sendButton: {
    width: 38,
    minHeight: 38,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 19,
  },
  audioStatus: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 6,
    minHeight: 28,
  },
  plainButton: { borderWidth: 0, backgroundColor: "transparent" },
  page: { padding: 24, gap: 18, paddingBottom: 35 },
  dictionaryPage: { paddingHorizontal: 20, paddingTop: 12, gap: 10, paddingBottom: 24 },
  pageTitle: {
    fontFamily: fonts.serif,
    color: c.ink,
    fontSize: 33,
    lineHeight: 40,
    fontWeight: "400",
    letterSpacing: -0.8,
  },
  statsList: { gap: 10 },
  statCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  statIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.pale,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontFamily: fonts.serif,
    color: c.ink,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "400",
  },
  largeIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: c.pale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  corrections: {
    marginTop: 8,
    paddingLeft: 12,
    paddingVertical: 4,
    gap: 4,
    borderLeftWidth: 2,
    borderLeftColor: c.accent,
  },
  hints: { alignSelf: "stretch", gap: 2 },
  themeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper },
  themeName: { flex: 1, color: c.ink, fontFamily: fonts.serif, fontSize: 18, lineHeight: 24 },
  highlightLine: { color: c.muted, fontFamily: fonts.serif, fontSize: 16, lineHeight: 23, paddingHorizontal: 6, paddingBottom: 6 },
  // What a phrase to recall means: a pill with a line round it.
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: c.paper },
  pillText: { color: c.ink, fontFamily: fonts.sans, fontSize: 15, lineHeight: 20 },
  pillGot: { color: c.muted, fontFamily: fonts.serif, fontSize: 16, lineHeight: 24 },
  pillPhrase: { color: c.accentText, fontFamily: fonts.serif, fontSize: 16, lineHeight: 22 },
  translationText: { alignSelf: "stretch", color: c.muted, fontFamily: fonts.serif, fontSize: 17, lineHeight: 25 },
  hintText: { color: c.muted, fontFamily: fonts.serif, fontSize: 18, lineHeight: 27 },
  hintWord: { color: c.ink, fontWeight: "700" },
  // A suggested word is set apart by colour and weight. Not by italics: in
  // Russian those are cursive letterforms, which a learner reads less easily.
  hintSuggested: { color: c.accentText, fontWeight: "400" },
  hintSave: { color: c.accentText, fontFamily: fonts.sans, fontSize: 13 },
  correctionsText: { color: c.ink, fontFamily: fonts.sans, fontSize: 15, lineHeight: 22 },
  notice: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.yellow,
    borderTopWidth: 1,
    borderColor: c.line,
  },
});
