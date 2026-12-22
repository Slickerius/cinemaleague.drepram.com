"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import countries from "world-countries";
import BrandMark from "@/components/brand-mark";
import { trackAnalytics } from "@/lib/analytics";
import { modes, type BaseGameMode, type GameMode } from "@/lib/game";
import { appendShareUrl, buildShareMessage as makeShareMessage } from "@/lib/share-copy";

const MUSIC_VOLUME = 0.1;

type Screen = "home" | "queue" | "match" | "result";
type ApiRating = { rating: number; games: number; wins: number; draws: number; losses: number; correct_answers: number };
type BoardEntry = { rank: number; id: string; country: string; rating: number; games: number; wins: number; draws: number; losses: number };
type RoundReview = { index: number; prompt: string; filmTitle?: string; filmYear?: number; options: string[]; answerIndex: number; you: { optionIndex: number; correct: boolean; points: number }; opponent: { optionIndex: number; correct: boolean; points: number } };
type LiveState = {
  id: string;
  status: "active" | "completed";
  mode: GameMode;
  roundIndex?: number;
  deadlineAt?: string;
  question?: { index: number; mode: BaseGameMode; prompt: string; options: string[]; film: { id: number; backdropPath: string } };
  you?: { id?: string; country: string; score: number; correct?: number; answered: boolean; optionIndex?: number | null };
  opponent?: { country: string; score: number; correct?: number; answered: boolean };
  score?: { you: number; opponent: number };
  rated?: boolean;
  forfeited?: boolean;
  youForfeited?: boolean;
  ratingSettled?: boolean;
  ratingReason?: string | null;
  version?: number;
  ratings?: { scope: "player" | "country"; subject_id: string; before_rating: number; after_rating: number; delta: number }[];
  roundReview?: RoundReview | null;
  roundResults?: RoundReview[];
};
type RatingChange = { before: number; after: number; delta: number };
type RematchProposal = { mode: GameMode; yourMode: GameMode | null; opponentMode: GameMode | null; modeMismatch: boolean; youRequested: boolean; opponentRequested: boolean };
type GoogleProfile = { email: string; displayName: string | null; avatarUrl: string | null };

const countryCodes = new Map(countries.map((item) => [item.name.common, item.cca2.toLowerCase()]));
const countryFlagEmojis = new Map(countries.map((item) => [item.cca2.toLowerCase(), item.flag]));
const canonicalHost = "cinemaleague.drepram.com";
const legacyHosts = new Set(["cinenations.drepram.com", "cl.drepram.com"]);
const migrationHashPrefix = "#cinema-league-migrate=";
const transferableLocalStorageKeys = [
  "cinenations-device-id",
  "cinenations-sound-effects",
  "cinenations-music-v3",
];
const historicalFlagCodes: Record<string, string> = {
  "East Germany": "de",
  "West Germany": "de",
  "Hong Kong SAR China": "hk",
};
const ROUND_DURATION_SECONDS = 15;

function triggerHaptic(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
}

function getApiBase() {
  if (typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname)) return `http://${window.location.hostname}:4100`;
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return "";
}

function CountryFlag({ country, className = "" }: { country: string; className?: string }) {
  if (!country) return null;
  const code = historicalFlagCodes[country] ?? countryCodes.get(country) ?? "un";
  return <span className={`fi fi-${code} country-flag-svg ${className}`} role="img" aria-label={`${country} flag`} />;
}

function countryFlagEmoji(country: string) {
  const code = historicalFlagCodes[country] ?? countryCodes.get(country);
  return code ? countryFlagEmojis.get(code) ?? "" : "";
}

function RoundReviewCard({ review, youCountry, opponentCountry }: { review: RoundReview; youCountry: string; opponentCountry: string }) {
  const selectedAnswer = (index: number) => index >= 0 ? review.options[index] : "Timed out";
  const correctAnswer = review.options[review.answerIndex] ?? "Unavailable";
  const youOutcomeClass = review.you.correct ? "round-review-pick-correct" : "round-review-pick-wrong";
  const opponentOutcomeClass = review.opponent.correct ? "round-review-pick-correct" : "round-review-pick-wrong";
  return (
    <article className="round-review">
      <div className="round-review-heading">
        <strong>{review.prompt}</strong>
        <p>Correct answer: {correctAnswer}{review.filmTitle && review.filmTitle !== correctAnswer ? ` · Film: ${review.filmTitle}${review.filmYear ? ` (${review.filmYear})` : ""}` : review.filmYear ? ` (${review.filmYear})` : ""}</p>
      </div>
      <div className="round-review-picks">
        <p className={youOutcomeClass}><strong><CountryFlag country={youCountry} /> You:</strong> {selectedAnswer(review.you.optionIndex)} <span>{review.you.correct ? `✓ ${review.you.points} pts` : review.you.optionIndex < 0 ? "· timed out" : "· incorrect"}</span></p>
        <p className={opponentOutcomeClass}><strong><CountryFlag country={opponentCountry} /> Rival:</strong> {selectedAnswer(review.opponent.optionIndex)} <span>{review.opponent.correct ? `✓ ${review.opponent.points} pts` : review.opponent.optionIndex < 0 ? "· timed out" : "· incorrect"}</span></p>
      </div>
    </article>
  );
}

export default function CinemaLeague() {
  const [mode, setMode] = useState<GameMode>("mixed");
  const [country, setCountry] = useState("");
  const [googleProfile, setGoogleProfile] = useState<GoogleProfile | null>(null);
  const [googleAuthStatus, setGoogleAuthStatus] = useState<"checking" | "available" | "not-configured" | "unavailable">("checking");
  const [authBusy, setAuthBusy] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [roundIndex, setRoundIndex] = useState(0);
  const [seconds, setSeconds] = useState(15);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [opponentCorrectCount, setOpponentCorrectCount] = useState(0);
  const [opponent, setOpponent] = useState("France");
  const [deviceId, setDeviceId] = useState("");
  const [apiBase, setApiBase] = useState("");
  const [apiPlayerId, setApiPlayerId] = useState("");
  const [apiRatings, setApiRatings] = useState<Record<string, ApiRating>>({});
  const [countryLeaderboard, setCountryLeaderboard] = useState<BoardEntry[]>([]);
  const [leaderboardState, setLeaderboardState] = useState<"loading" | "loaded" | "unavailable">("loading");
  const [queueMode, setQueueMode] = useState<GameMode | null>(null);
  const [liveMatchId, setLiveMatchId] = useState("");
  const [liveState, setLiveState] = useState<LiveState | null>(null);
  const [roundReview, setRoundReview] = useState<RoundReview | null>(null);
  const [roundResults, setRoundResults] = useState<RoundReview[]>([]);
  const [notice, setNotice] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [ratingChange, setRatingChange] = useState<RatingChange | null>(null);
  const [friendPanelOpen, setFriendPanelOpen] = useState(false);
  const [friendJoinCode, setFriendJoinCode] = useState("");
  const [pendingInviteCode, setPendingInviteCode] = useState("");
  const [friendCode, setFriendCode] = useState("");
  const [friendInviteLink, setFriendInviteLink] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [rematchState, setRematchState] = useState<"idle" | "waiting" | "opponent" | "unavailable">("idle");
  const [rematchProposal, setRematchProposal] = useState<RematchProposal | null>(null);
  const [resultModeEdited, setResultModeEdited] = useState(false);
  const [pendingRematchMode, setPendingRematchMode] = useState<GameMode | null>(null);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicPlaybackActive, setMusicPlaybackActive] = useState(false);
  const [audioPanelOpen, setAudioPanelOpen] = useState(false);
  const [audioPreferencesLoaded, setAudioPreferencesLoaded] = useState(false);
  const answerRef = useRef(false);
  const liveStateRef = useRef<LiveState | null>(null);
  const liveResultRef = useRef(false);
  const rematchBusyRef = useRef(false);
  const trackedRematchIdsRef = useRef(new Set<string>());
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const confirmSoundRef = useRef<HTMLAudioElement>(null);
  const correctSoundRef = useRef<HTMLAudioElement>(null);
  const wrongSoundRef = useRef<HTMLAudioElement>(null);
  const matchWinSoundRef = useRef<HTMLAudioElement>(null);
  const lastTimerCueRef = useRef<number | null>(null);
  const shareTemplateIndexRef = useRef(0);
  const selectedMode = modes.find((item) => item.id === mode) ?? modes[0];
  const categoryRematchUpdatePending = resultModeEdited && (!rematchProposal?.yourMode || mode !== rematchProposal.yourMode);
  const rematchProposalText = (() => {
    if (!rematchProposal) return "";
    if (rematchProposal.modeMismatch) {
      const proposedModes = [rematchProposal.yourMode, rematchProposal.opponentMode]
        .filter((value): value is GameMode => Boolean(value))
        .sort((a, b) => modes.findIndex((item) => item.id === a) - modes.findIndex((item) => item.id === b));
      const names = [...new Set(proposedModes)].map((value) => modes.find((item) => item.id === value)?.name ?? value);
      return `Category proposals differ (${names.join(" / ")}). Choose one category and click Rematch; both players must agree.`;
    }
    const proposalName = modes.find((item) => item.id === rematchProposal.mode)?.name ?? selectedMode.name;
    return `Rematch proposed in ${proposalName}. It starts when both players agree.`;
  })();
  const displayedCountryLeaderboard = countryLeaderboard.slice(0, 10).map((entry, index) => ({ ...entry, rank: index + 1 }));
  const activeQuestion = liveState?.question;
  const activeFilm = activeQuestion?.film;
  const musicToggleLabel = musicEnabled ? (musicPlaybackActive ? "Turn music off" : "Start music") : "Turn music on";
  const setMusicAudio = useCallback((audio: HTMLAudioElement | null) => {
    musicAudioRef.current = audio;
    if (audio) audio.volume = MUSIC_VOLUME;
  }, []);

  const playAudioClip = useCallback((audio: HTMLAudioElement | null, volumeScale = 1) => {
    if (!soundEffectsEnabled || !audio) return;
    audio.currentTime = 0;
    audio.volume = volumeScale;
    void audio.play().catch(() => {});
  }, [soundEffectsEnabled]);

  const playAnswerFeedback = useCallback((correct: boolean) => {
    const audio = correct ? correctSoundRef.current : wrongSoundRef.current;
    playAudioClip(audio);
  }, [playAudioClip]);

  const playMatchWin = useCallback(() => {
    const audio = matchWinSoundRef.current;
    if (!audio) return;
    playAudioClip(audio);
  }, [playAudioClip]);

  const playAnswerTap = useCallback(() => {
    playAudioClip(confirmSoundRef.current, 0.8);
  }, [playAudioClip]);

  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase();
    if (legacyHosts.has(hostname)) {
      const data = Object.fromEntries(transferableLocalStorageKeys
        .map((key) => [key, window.localStorage.getItem(key)] as const)
        .filter((entry): entry is readonly [string, string] => entry[1] !== null));
      const target = new URL(window.location.href);
      target.hostname = canonicalHost;
      target.hash = `cinema-league-migrate=${encodeURIComponent(JSON.stringify(data))}`;
      window.location.replace(target.toString());
      return;
    }
    if (hostname === canonicalHost && window.location.hash.startsWith(migrationHashPrefix)) {
      try {
        const data = JSON.parse(decodeURIComponent(window.location.hash.slice(migrationHashPrefix.length))) as Record<string, unknown>;
        for (const key of transferableLocalStorageKeys) {
          if (typeof data[key] === "string") window.localStorage.setItem(key, data[key]);
        }
      } catch {
        // Ignore malformed transfer data and let the normal first-visit setup run.
      }
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("google");
    if (!result) return;
    setNotice(result === "success" ? "Your Google profile is ready across devices." : result === "cancelled" ? "Google sign-in was cancelled." : "Google sign-in could not be completed. Try again.");
    params.delete("google");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, []);

  useEffect(() => {
    if (legacyHosts.has(window.location.hostname.toLowerCase())) return;
    window.localStorage.removeItem("cinenations-country");
    window.localStorage.removeItem("cinenations-country-manual");
    let id = window.localStorage.getItem("cinenations-device-id");
    if (!id) {
      id = window.crypto.randomUUID();
      window.localStorage.setItem("cinenations-device-id", id);
    }
    setDeviceId(id);
    setApiBase(getApiBase());
  }, []);

  useEffect(() => {
    if (legacyHosts.has(window.location.hostname.toLowerCase())) return;
    const storedEffects = window.localStorage.getItem("cinenations-sound-effects");
    const storedMusic = window.localStorage.getItem("cinenations-music-v3");
    if (storedEffects !== null) setSoundEffectsEnabled(storedEffects === "true");
    if (storedMusic !== null) setMusicEnabled(storedMusic === "true");
    setAudioPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!audioPreferencesLoaded) return;
    window.localStorage.setItem("cinenations-sound-effects", String(soundEffectsEnabled));
    window.localStorage.setItem("cinenations-music-v3", String(musicEnabled));
  }, [audioPreferencesLoaded, musicEnabled, soundEffectsEnabled]);

  useEffect(() => {
    if (!audioPreferencesLoaded) return;
    const music = musicAudioRef.current;
    if (!music) return;
    music.volume = MUSIC_VOLUME;
    if (musicEnabled) {
      void music.play().catch(() => {});
    } else {
      music.pause();
      if (!musicEnabled) music.currentTime = 0;
    }
  }, [audioPreferencesLoaded, musicEnabled]);

  const toggleMusic = () => {
    const audio = musicAudioRef.current;
    if (musicEnabled && audio?.paused) {
      audio.volume = MUSIC_VOLUME;
      void audio.play().catch(() => {});
      return;
    }
    const nextEnabled = !musicEnabled;
    setMusicEnabled(nextEnabled);
    if (!audio) return;
    if (nextEnabled) {
      audio.volume = MUSIC_VOLUME;
      void audio.play().catch(() => {});
    } else if (!nextEnabled) {
      audio.pause();
      audio.currentTime = 0;
    }
  };

  const signInWithGoogle = async () => {
    if (googleAuthStatus !== "available") return setNotice(googleAuthStatus === "not-configured" ? "Google sign-in is not configured yet." : "Your profile is still loading. Try again in a moment.");
    if (!apiBase || !deviceId) return setNotice("Your guest profile is still loading. Try again in a moment.");
    setAuthBusy(true);
    setNotice("");
    try {
      const response = await fetch(`${apiBase}/v1/auth/google/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
        body: "{}",
      });
      const result = await response.json();
      if (!response.ok || typeof result.authorizationUrl !== "string") throw new Error(result.message ?? "Google sign-in could not be started.");
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setAuthBusy(false);
      setNotice(error instanceof Error ? error.message : "Google sign-in could not be started.");
    }
  };

  const signOutFromGoogle = async () => {
    if (!apiBase || !deviceId) return setNotice("Your profile is still loading. Try again in a moment.");
    setAuthBusy(true);
    try {
      const response = await fetch(`${apiBase}/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
        body: "{}",
      });
      if (!response.ok) throw new Error("Could not sign out of Google.");
      window.location.reload();
    } catch (error) {
      setAuthBusy(false);
      setNotice(error instanceof Error ? error.message : "Could not sign out of Google.");
    }
  };

  useEffect(() => {
    if (!apiBase || !deviceId) return;
    let stopped = false;
    fetch(`${apiBase}/v1/guest/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
      body: "{}",
    }).then(async (response) => {
      if (!response.ok) throw new Error("Guest session unavailable");
      const session = await response.json();
      if (stopped) return;
      setApiPlayerId(session.playerId);
      setApiRatings(session.ratings ?? {});
      setGoogleProfile(session.googleProfile ?? null);
      setGoogleAuthStatus(session.googleAuthAvailable === true ? "available" : "not-configured");
      if (session.countryCode) setCountry(session.countryCode);
    }).catch(() => {
      if (!stopped) {
        setApiPlayerId("");
        setGoogleAuthStatus("unavailable");
      }
    });
    return () => { stopped = true; };
  }, [apiBase, deviceId]);

  useEffect(() => {
    if (!apiBase) {
      setCountryLeaderboard([]);
      setLeaderboardState("unavailable");
      return;
    }
    if (screen !== "home") return;
    let stopped = false;
    let busy = false;
    setLeaderboardState("loading");
    const refreshLeaderboard = async () => {
      if (stopped || busy || document.visibilityState === "hidden") return;
      busy = true;
      try {
        const response = await fetch(`${apiBase}/v1/leaderboard?scope=countries&mode=${mode}&limit=10`);
        if (!response.ok) throw new Error("Leaderboard unavailable");
        const result = await response.json();
        if (!stopped) {
          setCountryLeaderboard(result.entries ?? []);
          setLeaderboardState("loaded");
        }
      } catch {
        if (!stopped) {
          setCountryLeaderboard([]);
          setLeaderboardState("unavailable");
        }
      } finally {
        busy = false;
      }
    };
    const refreshWhenVisible = () => { if (document.visibilityState === "visible") void refreshLeaderboard(); };
    void refreshLeaderboard();
    const interval = window.setInterval(() => { void refreshLeaderboard(); }, 15_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [apiBase, mode, screen]);

  const fetchLiveState = useCallback(async (matchId: string) => {
    const response = await fetch(`${apiBase}/v1/matches/${matchId}`, { headers: { "X-Device-ID": deviceId } });
    if (!response.ok) throw new Error("Could not read the live match state.");
    return response.json() as Promise<LiveState>;
  }, [apiBase, deviceId]);

  const applyLiveState = useCallback((next: LiveState) => {
    const previous = liveStateRef.current;
    if (previous?.id === next.id && previous.version !== undefined && next.version !== undefined && next.version < previous.version) return;
    if (next.status === "active" && previous?.id !== next.id) {
      trackAnalytics("match_started", { game_mode: next.mode, is_rated: next.rated !== false });
    }
    if (next.roundIndex !== undefined && next.roundIndex !== previous?.roundIndex) {
      setSelected(null);
      answerRef.current = false;
    }
    if (next.you?.answered && next.you.optionIndex !== undefined && next.you.optionIndex !== null && next.you.optionIndex >= 0) {
      const selectedOption = next.question?.options[next.you.optionIndex];
      if (selectedOption) setSelected(selectedOption);
      answerRef.current = true;
    }
    liveStateRef.current = next;
    setLiveState(next);
    if (next.roundReview?.index !== previous?.roundReview?.index) {
      const review = next.roundReview ?? null;
      if (review) {
        triggerHaptic(review.you.correct ? [16, 35, 22] : [60, 35, 60]);
        playAnswerFeedback(review.you.correct);
      }
      setRoundReview(review);
    }
    setMode(next.mode);
    if (next.roundIndex !== undefined) setRoundIndex(next.roundIndex);
    setScore(next.you?.score ?? next.score?.you ?? 0);
    setOpponentScore(next.opponent?.score ?? next.score?.opponent ?? 0);
    setCorrectCount(next.you?.correct ?? 0);
    setOpponentCorrectCount(next.opponent?.correct ?? 0);
    if (next.opponent?.country) setOpponent(next.opponent.country);
    if (next.deadlineAt) setSeconds(Math.max(0, Math.ceil((new Date(next.deadlineAt).getTime() - Date.now()) / 1000)));
    if (next.status === "completed") {
      if (previous?.status !== "completed") {
        const youScore = next.you?.score ?? next.score?.you ?? 0;
        const rivalScore = next.opponent?.score ?? next.score?.opponent ?? 0;
        trackAnalytics("match_completed", {
          game_mode: next.mode,
          is_rated: next.rated !== false,
          outcome: youScore > rivalScore ? "win" : youScore === rivalScore ? "draw" : "loss",
          right_answers: next.you?.correct ?? 0,
          was_forfeited: Boolean(next.forfeited),
        });
        if (youScore > rivalScore) {
          triggerHaptic([18, 35, 18, 35, 60]);
          playMatchWin();
        } else if (youScore < rivalScore) {
          triggerHaptic([55, 35, 55]);
          playAnswerFeedback(false);
        } else {
          triggerHaptic([18, 40, 18]);
        }
        setRematchState("idle");
        setRematchProposal(null);
        setResultModeEdited(false);
        setPendingRematchMode(null);
      }
      setRoundResults(next.roundResults ?? []);
      const playerId = next.you?.id ?? apiPlayerId;
      const playerRatingEvent = next.ratings?.find((event) => event.scope === "player" && event.subject_id === playerId);
      if (playerRatingEvent) setRatingChange({ before: playerRatingEvent.before_rating, after: playerRatingEvent.after_rating, delta: playerRatingEvent.delta });
      setScreen("result");
      if (apiBase && next.rated !== false) {
        fetch(`${apiBase}/v1/leaderboard?scope=countries&mode=${next.mode}&limit=10`)
          .then(async (response) => response.ok ? response.json() : null)
          .then((result) => { if (result?.entries) { setCountryLeaderboard(result.entries); setLeaderboardState("loaded"); } })
          .catch(() => {});
      }
      if (next.rated !== false && !liveResultRef.current && apiBase && deviceId) {
        liveResultRef.current = true;
        fetch(`${apiBase}/v1/me`, { headers: { "X-Device-ID": deviceId } })
          .then((response) => response.ok ? response.json() : null)
          .then((profile) => { if (profile?.ratings) setApiRatings(profile.ratings); })
          .catch(() => {});
      }
    }
  }, [apiBase, apiPlayerId, deviceId, playAnswerFeedback, playMatchWin]);

  const enterRematch = useCallback(async (matchId: string) => {
    setLiveMatchId(matchId);
    liveStateRef.current = null;
    liveResultRef.current = false;
    answerRef.current = false;
    setRatingChange(null);
    setRoundReview(null);
    setRoundResults([]);
    setRoundIndex(0);
    setSelected(null);
    setRematchState("idle");
    setRematchProposal(null);
    setResultModeEdited(false);
    setPendingRematchMode(null);
    setCategoryPickerOpen(false);
    setScreen("match");
    const next = await fetchLiveState(matchId);
    if (!trackedRematchIdsRef.current.has(matchId)) {
      trackedRematchIdsRef.current.add(matchId);
      trackAnalytics("rematch_started", { game_mode: next.mode, is_rated: next.rated !== false });
    }
    applyLiveState(next);
  }, [applyLiveState, fetchLiveState]);

  useEffect(() => {
    if (screen !== "result" || !liveMatchId || !apiBase || !deviceId) return;
    let stopped = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch(`${apiBase}/v1/matches/${liveMatchId}/rematch`, { headers: { "X-Device-ID": deviceId } });
        if (!response.ok) return;
        const result = await response.json();
        if (stopped) return;
        if (result.status === "matched" && result.matchId) {
          await enterRematch(result.matchId);
        } else if (result.status === "unavailable") {
          setRematchState("unavailable");
          setRematchProposal(null);
          setNotice("A rematch is unavailable because one of you is already in another match.");
        } else if (result.youRequested || result.opponentRequested) {
          setRematchProposal({
            mode: result.mode ?? liveStateRef.current?.mode ?? mode,
            yourMode: result.yourMode ?? null,
            opponentMode: result.opponentMode ?? null,
            modeMismatch: Boolean(result.modeMismatch),
            youRequested: Boolean(result.youRequested),
            opponentRequested: Boolean(result.opponentRequested),
          });
          setPendingRematchMode(result.opponentMode ?? result.yourMode ?? result.mode ?? mode);
          if (result.opponentRequested && !resultModeEdited) setMode(result.opponentMode ?? result.mode ?? mode);
          setRematchState(result.modeMismatch ? result.youChangedMode ? "waiting" : "opponent" : result.opponentRequested && !result.youRequested ? "opponent" : "waiting");
        } else {
          setRematchProposal(null);
        }
      } catch {
        // The result stays usable if the rematch status request fails.
      } finally {
        busy = false;
      }
    };
    const interval = window.setInterval(() => { void poll(); }, 1600);
    void poll();
    return () => { stopped = true; window.clearInterval(interval); };
  }, [apiBase, deviceId, enterRematch, liveMatchId, mode, resultModeEdited, screen]);

  useEffect(() => {
    if (!apiBase || !deviceId || !country || screen !== "home" || pendingInviteCode || isPairing) return;
    let stopped = false;
    fetch(`${apiBase}/v1/me`, { headers: { "X-Device-ID": deviceId } })
      .then(async (response) => response.ok ? response.json() : null)
      .then(async (profile) => {
        if (stopped || !profile) return;
        if (profile.activeMatchId) {
          setLiveMatchId(profile.activeMatchId);
          liveStateRef.current = null;
          liveResultRef.current = false;
          setRatingChange(null);
          setRoundReview(null);
          setRoundResults([]);
          setScreen("match");
          applyLiveState(await fetchLiveState(profile.activeMatchId));
        } else if (profile.pendingInvite?.code) {
          setFriendCode(profile.pendingInvite.code);
          setFriendInviteLink(`${window.location.origin}/?join=${profile.pendingInvite.code}`);
          if (profile.pendingInvite.mode) setMode(profile.pendingInvite.mode);
          setScreen("queue");
        }
      })
      .catch(() => {});
    return () => { stopped = true; };
  }, [apiBase, applyLiveState, country, deviceId, fetchLiveState, isPairing, pendingInviteCode, screen]);

  const reviewIndex = roundReview?.index;
  useEffect(() => {
    if (reviewIndex === undefined) return;
    const timer = window.setTimeout(() => setRoundReview(null), 5500);
    return () => window.clearTimeout(timer);
  }, [reviewIndex]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (screen !== "match" || selected !== null) {
      lastTimerCueRef.current = null;
      return;
    }
    if (seconds > 5) {
      lastTimerCueRef.current = null;
      return;
    }
    if ([5, 3, 1].includes(seconds) && lastTimerCueRef.current !== seconds) {
      lastTimerCueRef.current = seconds;
      triggerHaptic(seconds === 1 ? [24, 30, 24] : 12);
    }
  }, [screen, seconds, selected]);

  useEffect(() => {
    if (screen !== "queue" || !queueMode || !apiBase || !deviceId) return;
    let stopped = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch(`${apiBase}/v1/matches/queue`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
          body: JSON.stringify({ mode: queueMode }),
        });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          if (response.status === 409 && error.error === "invite_exists") throw new Error("friend-invite-active");
          throw new Error("Matchmaking is unavailable.");
        }
        const result = await response.json();
        if (result.status === "matched" && result.matchId && !stopped) {
          setQueueMode(null);
          setLiveMatchId(result.matchId);
          liveStateRef.current = null;
          liveResultRef.current = false;
          setRatingChange(null);
          setRoundReview(null);
          setRoundResults([]);
          setRoundIndex(0);
          setSelected(null);
          answerRef.current = false;
          setScreen("match");
          const snapshot = await fetchLiveState(result.matchId);
          if (!stopped) applyLiveState(snapshot);
        }
      } catch (error) {
        if (!stopped && error instanceof Error && error.message === "friend-invite-active") {
          setQueueMode(null);
          setScreen("home");
          setNotice("Cancel your friend invite before entering public matchmaking.");
        } else if (!stopped) setNotice("The VPS match service is unavailable. Try again shortly.");
      } finally {
        busy = false;
      }
    };
    const interval = window.setInterval(poll, 900);
    void poll();
    return () => { stopped = true; window.clearInterval(interval); };
  }, [apiBase, applyLiveState, country, deviceId, fetchLiveState, queueMode, screen]);

  useEffect(() => {
    if (screen !== "queue" || !friendCode || !apiBase || !deviceId) return;
    let stopped = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch(`${apiBase}/v1/friends/${friendCode}`, { headers: { "X-Device-ID": deviceId } });
        if (!response.ok) throw new Error("This invite expired. Create a new one.");
        const result = await response.json();
        if (!stopped && result.status === "matched" && result.matchId) {
          setLiveMatchId(result.matchId);
          liveStateRef.current = null;
          liveResultRef.current = false;
          setRatingChange(null);
          setRoundReview(null);
          setRoundResults([]);
          setRoundIndex(0);
          setSelected(null);
          answerRef.current = false;
          setScreen("match");
          const snapshot = await fetchLiveState(result.matchId);
          if (!stopped) applyLiveState(snapshot);
        }
      } catch (error) {
        if (!stopped) {
          setNotice(error instanceof Error ? error.message : "Invite status is unavailable.");
          setFriendCode("");
          setScreen("home");
        }
      } finally {
        busy = false;
      }
    };
    const interval = window.setInterval(() => { void poll(); }, 1200);
    void poll();
    return () => { stopped = true; window.clearInterval(interval); };
  }, [apiBase, applyLiveState, deviceId, fetchLiveState, friendCode, screen]);

  useEffect(() => {
    if (screen !== "match" || !liveMatchId || !apiBase || !deviceId) return;
    let stopped = false;
    let busy = false;
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const snapshot = await fetchLiveState(liveMatchId);
        if (!stopped) applyLiveState(snapshot);
      } catch {
        if (!stopped) setNotice("Connection to the match service was interrupted. Reconnecting…");
      } finally {
        busy = false;
      }
    };
    const interval = window.setInterval(refresh, 850);
    void refresh();
    return () => { stopped = true; window.clearInterval(interval); };
  }, [apiBase, applyLiveState, deviceId, fetchLiveState, liveMatchId, screen]);

  useEffect(() => {
    if (!liveMatchId || liveState?.roundIndex === undefined) return;
    setSelected(null);
    answerRef.current = false;
  }, [liveMatchId, liveState?.roundIndex]);

  const startMatch = async (nextMode: GameMode = mode) => {
    setCategoryPickerOpen(false);
    trackAnalytics("match_start_clicked", { game_mode: nextMode });
    if (!country) {
      setNotice("Detecting your country. Try again in a moment.");
      return;
    }
    if (!apiBase || !deviceId) {
      setNotice("Live matchmaking is unavailable. Please reload and try again.");
      return;
    }
    setIsPairing(true);
    setNotice("");
    try {
      if (!apiPlayerId) {
        const sessionResponse = await fetch(`${apiBase}/v1/guest/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
          body: "{}",
        });
        if (!sessionResponse.ok) throw new Error("VPS guest session is unavailable.");
        const session = await sessionResponse.json();
        setApiPlayerId(session.playerId);
        setApiRatings(session.ratings ?? {});
      }
      const response = await fetch(`${apiBase}/v1/matches/queue`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
        body: JSON.stringify({ mode: nextMode }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message ?? "VPS match service is unavailable.");
      }
      const result = await response.json();
      if (result.status === "matched" && result.matchId) {
        setQueueMode(null);
        setLiveMatchId(result.matchId);
        liveStateRef.current = null;
        liveResultRef.current = false;
        setRatingChange(null);
        setScore(0);
        setOpponentScore(0);
        setCorrectCount(0);
        setOpponentCorrectCount(0);
        setFriendCode("");
        setRoundIndex(0);
        setSelected(null);
        setIsPairing(false);
        setScreen("match");
        applyLiveState(await fetchLiveState(result.matchId));
      } else {
        trackAnalytics("matchmaking_queued", { game_mode: nextMode });
        setQueueMode(nextMode);
        setIsPairing(false);
        setScreen("queue");
      }
    } catch (error) {
      setIsPairing(false);
      trackAnalytics("matchmaking_failed", { game_mode: nextMode });
      setNotice(error instanceof Error ? error.message : "Could not reach live matchmaking. Please try again.");
    }
  };

  const createFriendInvite = async () => {
    if (!country) return setNotice("Detecting your country. Try again in a moment.");
    if (!apiBase || !deviceId) return setNotice("Live matchmaking is unavailable. Please reload and try again.");
    setIsPairing(true);
    setNotice("");
    try {
      let response: Response | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await fetch(`${apiBase}/v1/friends`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
            body: JSON.stringify({ mode }),
          });
          if (response.status < 500 || attempt === 1) break;
          await response.body?.cancel();
        } catch (error) {
          if (attempt === 1) throw error;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
      if (!response) throw new Error("Could not reach the invite service. Try again shortly.");
      const invite = await response.json();
      if (!response.ok) throw new Error(invite.message ?? "Could not create an invite. Try again shortly.");
      trackAnalytics("friend_invite_created", { game_mode: mode });
      const inviteLink = `${window.location.origin}/?join=${invite.code}`;
      setQueueMode(null);
      setFriendCode(invite.code);
      setFriendInviteLink(inviteLink);
      setRatingChange(null);
      setScreen("queue");
      void navigator.clipboard?.writeText(inviteLink).then(() => setNotice("Invite link copied.")).catch(() => setNotice("Invite created. Use the link below to share it."));
    } catch (error) {
      trackAnalytics("friend_invite_failed", { game_mode: mode });
      setNotice(error instanceof Error ? error.message : "Could not create an invite.");
    } finally {
      setIsPairing(false);
    }
  };

  const copyLink = async (value: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(successMessage);
    } catch {
      setNotice(value);
    }
  };

  const shareInvite = async () => {
    const text = appendShareUrl("🎬 Join my Cinema League friend match.", friendInviteLink);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        trackAnalytics("friend_invite_shared", { destination: "system_share" });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyLink(text, "Invite copied. Ready to share.");
    trackAnalytics("friend_invite_shared", { destination: "clipboard" });
  };

  const buildShareMessage = () => {
    const template = makeShareMessage({ country, opponent, countryFlag: countryFlagEmoji(country), opponentFlag: countryFlagEmoji(opponent), score, opponentScore, correctCount, opponentCorrectCount }, shareTemplateIndexRef.current);
    shareTemplateIndexRef.current += 1;
    return template;
  };

  const shareResult = async () => {
    const message = appendShareUrl(buildShareMessage(), `${window.location.origin}/`);
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        trackAnalytics("result_shared", { destination: "system_share" });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyLink(message, "Result copied. Ready to share.");
    trackAnalytics("result_shared", { destination: "clipboard" });
  };

  const shareResultToX = () => {
    const message = appendShareUrl(buildShareMessage(), `${window.location.origin}/`);
    const url = new URL("https://twitter.com/intent/tweet");
    url.searchParams.set("text", message);
    trackAnalytics("result_shared", { destination: "x" });
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  };

  const requestRematch = async () => {
    if (!apiBase || !deviceId || !liveMatchId || rematchBusyRef.current) return;
    trackAnalytics("rematch_requested", { game_mode: resultModeEdited ? mode : pendingRematchMode ?? mode });
    rematchBusyRef.current = true;
    setRematchState("waiting");
    try {
      const response = await fetch(`${apiBase}/v1/matches/${liveMatchId}/rematch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
        body: JSON.stringify({ mode: resultModeEdited ? mode : rematchState === "opponent" && pendingRematchMode ? pendingRematchMode : mode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Could not request a rematch.");
      if (result.status === "matched" && result.matchId) await enterRematch(result.matchId);
      else if (result.status === "unavailable") {
        setRematchState("unavailable");
        setNotice("A rematch is unavailable because one of you is already in another match.");
      } else {
        const proposal: RematchProposal = {
          mode: result.mode ?? mode,
          yourMode: result.yourMode ?? null,
          opponentMode: result.opponentMode ?? null,
          modeMismatch: Boolean(result.modeMismatch),
          youRequested: Boolean(result.youRequested),
          opponentRequested: Boolean(result.opponentRequested),
        };
        setRematchProposal(proposal);
        setPendingRematchMode(proposal.opponentMode ?? proposal.yourMode ?? proposal.mode);
        if (proposal.modeMismatch && !resultModeEdited) setMode(proposal.mode);
        setRematchState(proposal.modeMismatch ? result.youChangedMode ? "waiting" : "opponent" : proposal.opponentRequested && !proposal.youRequested ? "opponent" : "waiting");
        setResultModeEdited(false);
      }
    } catch (error) {
      setRematchState("idle");
      setNotice(error instanceof Error ? error.message : "Could not request a rematch.");
    } finally {
      rematchBusyRef.current = false;
    }
  };

  const joinFriendInvite = useCallback(async (rawCode = friendJoinCode) => {
    const code = rawCode.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8);
    if (code.length !== 8) return setNotice("Enter the 8-character invite code.");
    if (!country) return setNotice("Detecting your country. Try again in a moment.");
    if (!apiBase || !deviceId) return setNotice("Live matchmaking is unavailable. Please reload and try again.");
    setIsPairing(true);
    setNotice("");
    try {
      const response = await fetch(`${apiBase}/v1/friends/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId },
        body: "{}",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "This invite could not be joined.");
      if (result.status !== "matched" || !result.matchId) throw new Error("The invite is being matched. Try joining again in a moment.");
      trackAnalytics("friend_invite_joined", { game_mode: result.mode ?? mode });
      if (result.mode) setMode(result.mode);
      setQueueMode(null);
      setLiveMatchId(result.matchId);
      liveStateRef.current = null;
      liveResultRef.current = false;
      setRatingChange(null);
      setScore(0);
      setOpponentScore(0);
      setCorrectCount(0);
      setOpponentCorrectCount(0);
      setFriendCode("");
      setRoundIndex(0);
      setSelected(null);
      setScreen("match");
      applyLiveState(await fetchLiveState(result.matchId));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not join the invite.");
    } finally {
      setIsPairing(false);
    }
  }, [apiBase, applyLiveState, country, deviceId, fetchLiveState, friendJoinCode, mode]);

  const submitOption = useCallback(async (option: string, optionIndex: number) => {
    if (!liveMatchId || !apiBase || !deviceId) {
      setNotice("This match is not connected to the live service.");
      return;
    }
    if (answerRef.current) return;
    answerRef.current = true;
    playAnswerTap();
    triggerHaptic(12);
    setSelected(option);
    try {
      const response = await fetch(`${apiBase}/v1/matches/${liveMatchId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Device-ID": deviceId, "Idempotency-Key": window.crypto.randomUUID() },
        body: JSON.stringify({ roundIndex, optionIndex }),
      });
      if (!response.ok) throw new Error("The answer was not accepted. The round may have expired.");
      trackAnalytics("answer_submitted", { game_mode: liveStateRef.current?.mode ?? mode, round_number: roundIndex + 1 });
      applyLiveState(await response.json());
    } catch (error) {
      trackAnalytics("answer_submit_failed", { game_mode: liveStateRef.current?.mode ?? mode, round_number: roundIndex + 1 });
      setSelected(null);
      answerRef.current = false;
      setNotice(error instanceof Error ? error.message : "The answer could not be sent.");
    }
  }, [apiBase, applyLiveState, deviceId, liveMatchId, mode, playAnswerTap, roundIndex]);

  useEffect(() => {
    if (screen !== "match" || !activeQuestion || selected !== null || liveState?.you?.answered) return;
    const handleAnswerShortcut = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName))) return;
      if (!/^[1-4]$/.test(event.key)) return;
      const optionIndex = Number(event.key) - 1;
      const option = activeQuestion.options[optionIndex];
      if (!option) return;
      event.preventDefault();
      void submitOption(option, optionIndex);
    };
    window.addEventListener("keydown", handleAnswerShortcut);
    return () => window.removeEventListener("keydown", handleAnswerShortcut);
  }, [activeQuestion, liveState?.you?.answered, screen, selected, submitOption]);

  const cancelQueue = async () => {
    if (apiBase && deviceId && friendCode) {
      await fetch(`${apiBase}/v1/friends/${friendCode}`, { method: "DELETE", headers: { "X-Device-ID": deviceId } }).catch(() => {});
      setFriendCode("");
    } else if (apiBase && deviceId && queueMode) {
      await fetch(`${apiBase}/v1/matches/queue?mode=${queueMode}`, { method: "DELETE", headers: { "X-Device-ID": deviceId } }).catch(() => {});
    }
    setQueueMode(null);
    setScreen("home");
  };

  const replay = async () => {
    if (screen === "queue") await cancelQueue();
    if (screen === "match" && liveMatchId && apiBase && deviceId) {
      await fetch(`${apiBase}/v1/matches/${liveMatchId}/forfeit`, {
        method: "POST",
        headers: { "X-Device-ID": deviceId },
        keepalive: true,
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }
    setScreen("home");
    setCategoryPickerOpen(false);
    setLiveMatchId("");
    setLiveState(null);
    liveStateRef.current = null;
    setSelected(null);
    setRoundReview(null);
    setRoundResults([]);
    setFriendCode("");
    setFriendInviteLink("");
    setQueueMode(null);
    setRatingChange(null);
    setNotice("");
  };

  const changeCategory = async () => {
    setCategoryPickerOpen((open) => !open);
  };

  const chooseResultCategory = (nextMode: GameMode) => {
    setMode(nextMode);
    setResultModeEdited(true);
  };

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("join");
    if (!code) return;
    const inviteCode = code.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8);
    setFriendJoinCode(inviteCode);
    setPendingInviteCode(inviteCode);
    setFriendPanelOpen(true);
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (!pendingInviteCode || !apiBase || !deviceId || !country || screen !== "home" || isPairing) return;
    setPendingInviteCode("");
    void joinFriendInvite(pendingInviteCode);
  }, [apiBase, country, deviceId, isPairing, joinFriendInvite, pendingInviteCode, screen]);

  return (
    <main className={`app-shell ${screen === "home" ? "home-mode" : ""}`} onClickCapture={(event) => {
      if (!(event.target instanceof Element)) return;
      const control = event.target.closest("button, a");
      if (!control || control.matches(".answer-option")) return;
      triggerHaptic(8);
      playAnswerTap();
      const music = musicAudioRef.current;
      if (musicEnabled && music && music.paused && !control.matches("[data-audio-toggle='music']")) {
        music.volume = MUSIC_VOLUME;
        void music.play().catch(() => {});
      }
    }}>
      <audio ref={setMusicAudio} src="/audio/cinematic-ambient.mp3" loop preload="auto" onPlay={() => setMusicPlaybackActive(true)} onPause={() => setMusicPlaybackActive(false)} aria-hidden="true" tabIndex={-1} />
      <audio ref={confirmSoundRef} src="/audio/confirm-click.wav" preload="auto" aria-hidden="true" tabIndex={-1} />
      <audio ref={correctSoundRef} src="/audio/answer-correct.wav" preload="auto" aria-hidden="true" tabIndex={-1} />
      <audio ref={wrongSoundRef} src="/audio/answer-wrong.wav" preload="auto" aria-hidden="true" tabIndex={-1} />
      <audio ref={matchWinSoundRef} src="/audio/match-win.wav" preload="auto" aria-hidden="true" tabIndex={-1} />
      <header className="topbar">
        <a className="brand" href="#top" onClick={replay} aria-label="Cinema League home">
          <BrandMark />
          <span>Cinema League</span>
        </a>
        <nav className={mobileNavOpen ? "mobile-nav-open" : ""} aria-label="Main navigation">
          {screen === "home" ? <><a href="#modes" onClick={() => setMobileNavOpen(false)}>Trivia</a><a href="#device-stats" onClick={() => setMobileNavOpen(false)}>Your stats</a><a href="#table" onClick={() => setMobileNavOpen(false)}>Country table</a></> : <a href="#top" onClick={(event) => { event.preventDefault(); setMobileNavOpen(false); void replay(); }}>Home</a>}
        </nav>
        {screen === "home" && <button className={`header-profile-button ${googleProfile ? "profile-signed-in" : ""}`} type="button" aria-label={googleProfile ? "Sign out of Google" : "Sign in with Google"} title={googleProfile?.email ?? "Google profile"} disabled={authBusy || (!googleProfile && googleAuthStatus !== "available")} onClick={() => void (googleProfile ? signOutFromGoogle() : signInWithGoogle())}>{authBusy ? "Working…" : googleProfile ? "Sign out" : googleAuthStatus === "checking" ? "Checking…" : googleAuthStatus === "unavailable" ? "Unavailable" : googleAuthStatus === "not-configured" ? "Set up sign-in" : "Sign in"}</button>}
        {screen === "home" && <button className={`home-music-toggle ${musicPlaybackActive ? "audio-enabled" : ""}`} type="button" data-audio-toggle="music" aria-label={musicToggleLabel} aria-pressed={musicPlaybackActive} title={musicToggleLabel} disabled={!audioPreferencesLoaded} onClick={toggleMusic}><span aria-hidden="true">♫</span></button>}
        <button className="nav-menu-button" type="button" aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen((open) => !open)}>{mobileNavOpen ? "×" : "☰"}</button>
      </header>

      {screen === "home" && (
        <>
          <section className="home-content" id="top">
            <div className="mode-grid home-mode-grid" id="modes">
                {modes.map((item) => (
                  <button className={`mode-card ${mode === item.id ? "mode-active" : ""}`} key={item.id} onClick={() => { setMode(item.id); trackAnalytics("mode_selected", { game_mode: item.id, selection_context: "home" }); }} aria-pressed={mode === item.id}>
                  <span className="mode-symbol" aria-hidden="true">{item.emoji}</span>
                  <span className="mode-copy"><strong>{item.name}</strong><small>{item.descriptor}</small></span>
                </button>
              ))}
            </div>
            <div className="home-intro">
              <h1>Which country<br />knows cinema best?</h1>
              <p>Five film questions against a rival. Every right answer counts for your country.</p>
              <div className="home-country" role="status" aria-live="polite" aria-label={country ? `Country detected from IP: ${country}` : "Detecting your country from IP"}>
                <CountryFlag country={country} className="country-flag" />
                <span className="home-country-prompt">Detected from IP</span>
                <span className="home-country-select"><span className="home-country-value">{country || "Detecting location…"}</span></span>
              </div>
              <button className="button home-play" onClick={() => void startMatch()} disabled={isPairing || !country}>
                {isPairing ? <><span className="spinner" /> Finding a rival</> : !country ? "Detecting your country…" : <>Find a live rival <span aria-hidden="true">→</span></>}
              </button>
              <button className="button home-friend" onClick={() => setFriendPanelOpen((open) => !open)}>Challenge a friend</button>
              {friendPanelOpen && <section className="friend-panel" aria-label="Friend match">
                <div><strong>Play someone you know</strong><p>Create a private invite or enter a friend’s 8-character code. Friendly matches do not affect ratings.</p></div>
                <button className="button friend-create" onClick={createFriendInvite} disabled={isPairing || !country}>{isPairing ? "Preparing invite…" : "Create invite link"}</button>
                <div className="friend-join-row"><label htmlFor="friend-code">Invite code</label><input id="friend-code" value={friendJoinCode} onChange={(event) => setFriendJoinCode(event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8))} placeholder="8 characters" maxLength={8} /><button className="button friend-join" onClick={() => void joinFriendInvite()} disabled={isPairing || !country}>Join</button></div>
              </section>}
            </div>

            <section className="device-stats" id="device-stats">
              <div className="device-stats-heading"><div><h2>Your live stats</h2><p>Your player rating is saved with your ranked matches.</p></div></div>
              <div className="device-stat-grid">
                <div><small>Games</small><strong>{apiRatings[mode]?.games ?? "—"}</strong></div>
                <div><small>{selectedMode.name} Elo</small><strong>{apiRatings[mode]?.rating ?? "—"}</strong></div>
                <div><small>Win rate</small><strong>{apiRatings[mode]?.games ? `${Math.round(apiRatings[mode].wins / apiRatings[mode].games * 100)}%` : "—"}</strong></div>
                <div><small>Right answers</small><strong>{apiRatings[mode]?.correct_answers ?? "—"}</strong></div>
              </div>
            </section>
          </section>

          <section className="table-section" id="table">
            <div className="content-width table-layout">
              <div className="table-intro"><h2>Country rankings</h2><p>{apiBase ? `${selectedMode.name} · Ranked by Elo` : "Rankings appear after the first match between countries."}</p></div>
              <div className="empty-table">
                <div className="empty-table-head"><span>COUNTRY</span><span>RATING</span><span>GAMES</span></div>
                {displayedCountryLeaderboard.map((entry) => <div className="empty-table-row" key={entry.id}><span><b>{String(entry.rank).padStart(2, "0")}</b><strong><CountryFlag country={entry.country} className="leaderboard-country-flag" />{entry.country}</strong></span><span>{entry.rating}</span><span>{entry.games}</span></div>)}
                {displayedCountryLeaderboard.length === 0 && <p className="leaderboard-empty">{leaderboardState === "loading" ? "Loading country ratings…" : leaderboardState === "unavailable" ? "Country ratings are unavailable right now." : "Country ratings appear after the first ranked match between different countries."}</p>}
              </div>
            </div>
          </section>

        </>
      )}

      {screen === "queue" && (
        <section className="queue-screen">
          <span className="spinner" />
          <span className="eyebrow dark-eyebrow">{selectedMode.name.toUpperCase()} · {friendCode ? "FRIEND INVITE" : "WORLDWIDE QUEUE"}</span>
          <h1>{friendCode ? "Invite a friend." : "Finding a rival."}</h1>
          {friendCode ? <><p>Share this code or link. Your five-round unrated match begins when your friend joins.</p><div className="friend-code-card"><strong>{friendCode}</strong><div className="friend-share-actions"><button className="button button-dark" onClick={() => void copyLink(friendInviteLink, "Invite link copied.")}>Copy link</button><button className="button button-dark friend-share" onClick={() => void shareInvite()}>Share</button></div></div><a className="friend-share-link" href={friendInviteLink}>{friendInviteLink}</a></> : <p>Your five-question match begins as soon as an opponent is available.</p>}
          <button className="button button-dark" onClick={cancelQueue}>Cancel search</button>
        </section>
      )}

      {screen === "match" && activeQuestion && activeFilm && (
        <section className="game-screen">
          <div className="game-topline">
            <button className="back-button" onClick={replay}>← Leave match</button>
            <span className="game-round">ROUND {String(roundIndex + 1).padStart(2, "0")} / 05</span>
            <div className="game-audio-controls" role="group" aria-label="Game audio controls">
              <button className={`game-audio-icon ${soundEffectsEnabled ? "audio-enabled" : ""}`} type="button" aria-label={soundEffectsEnabled ? "Mute sound effects" : "Turn sound effects on"} aria-pressed={soundEffectsEnabled} title={soundEffectsEnabled ? "Mute sound effects" : "Turn sound effects on"} onClick={() => setSoundEffectsEnabled((enabled) => !enabled)}><span aria-hidden="true">{soundEffectsEnabled ? "◖))" : "◖×"}</span></button>
              <button className={`game-audio-icon ${musicPlaybackActive ? "audio-enabled" : ""}`} type="button" data-audio-toggle="music" aria-label={musicToggleLabel} aria-pressed={musicPlaybackActive} title={musicToggleLabel} disabled={!audioPreferencesLoaded} onClick={toggleMusic}><span aria-hidden="true">♫</span></button>
              <button className="game-audio-icon audio-settings-trigger" type="button" aria-label={audioPanelOpen ? "Close audio settings" : "Open audio settings"} aria-expanded={audioPanelOpen} onClick={() => setAudioPanelOpen((open) => !open)}><span aria-hidden="true">⋯</span></button>
              {audioPanelOpen && <div className="game-audio-popover" role="group" aria-label="Game audio settings">
                <div className="game-audio-setting"><span>Sound effects</span><button type="button" onClick={() => setSoundEffectsEnabled((enabled) => !enabled)}>{soundEffectsEnabled ? "Turn sounds off" : "Turn sounds on"}</button></div>
                <div className="game-audio-setting"><span>Background music</span><button type="button" data-audio-toggle="music" disabled={!audioPreferencesLoaded} onClick={toggleMusic}>{musicToggleLabel}</button></div>
                <p className="game-audio-volume-note">Music 10% · sound effects full volume</p>
              </div>}
            </div>
          </div>
          <div className="game-scorebar" aria-label={`${country}: ${correctCount} correct, ${score} points. ${opponent}: ${opponentCorrectCount} correct, ${opponentScore} points.`}>
            <span className="score-player score-you"><CountryFlag country={country} className="game-flag" /><strong>YOU <small>{correctCount}/5</small></strong></span>
            <strong className="score-points">{score} <small>PTS</small></strong>
            <span className="game-score-vs">VS</span>
            <strong className="score-points">{opponentScore} <small>PTS</small></strong>
            <span className="score-player score-them"><strong><small>{opponentCorrectCount}/5</small> THEM</strong><CountryFlag country={opponent} className="game-flag" /></span>
          </div>
          <div className={`game-progress round-timer-track ${seconds <= 5 ? "round-timer-low" : ""}`} role="progressbar" aria-label="Time remaining to answer" aria-valuemin={0} aria-valuemax={ROUND_DURATION_SECONDS} aria-valuenow={seconds} aria-valuetext={`${seconds} seconds remaining`}><span style={{ width: `${Math.max(0, Math.min(100, seconds / ROUND_DURATION_SECONDS * 100))}%` }} /></div>
          <p className="score-rule">CORRECT ANSWERS EARN 100–200 POINTS · FASTER ANSWERS EARN MORE</p>
          <div className="game-question"><div className="question-copy"><span className="eyebrow dark-eyebrow">{(modes.find((item) => item.id === activeQuestion.mode)?.name ?? selectedMode.name).toUpperCase()} · FRAME {roundIndex + 1}</span><h1>{activeQuestion.prompt}</h1></div></div>
          <div className="question-answer-layout">
            <div className="frame-stage">
              <Image src={`https://image.tmdb.org/t/p/w1280${activeFilm.backdropPath}`} alt={`Film backdrop question ${roundIndex + 1}`} fill sizes="(max-width: 760px) 100vw, 65vw" priority unoptimized />
              <div className="frame-overlay" />
            </div>
            <div className="answer-panel">
              <p className="answer-keyboard-hint">Press 1–4 to choose an answer</p>
              <div className="answer-grid" aria-label="Answer choices">
                {activeQuestion.options.map((option, index) => {
                  const visibleReview = roundReview?.index === roundIndex ? roundReview : null;
                  const correctAnswer = visibleReview?.answerIndex === index;
                  const youPicked = visibleReview?.you.optionIndex === index;
                  const opponentPicked = visibleReview?.opponent.optionIndex === index;
                  const wrongAnswer = Boolean(visibleReview && !correctAnswer && (youPicked || opponentPicked));
                  const answerClass = visibleReview ? (correctAnswer ? "answer-correct" : wrongAnswer ? (youPicked ? "answer-wrong" : "answer-opponent-wrong") : "") : selected === option ? "answer-selected" : "";
                  return <button key={`${liveMatchId}-${roundIndex}-${option}-${index}`} className={`answer-option ${answerClass}`} aria-pressed={selected === option} onClick={() => submitOption(option, index)} disabled={selected !== null || Boolean(liveState?.you?.answered)}>
                    <span className="option-letter" aria-hidden="true">{index + 1}</span><span>{option}</span>
                    <span className="answer-player-flags">{correctAnswer && <span className="answer-correct-mark" title="Correct answer">✓</span>}{youPicked && <span title={`You (${country})`}><CountryFlag country={country} /></span>}{opponentPicked && <span title={`Rival (${opponent})`}><CountryFlag country={opponent} /></span>}</span>
                  </button>;
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {screen === "result" && (
        <section className="result-screen">
          <span className="eyebrow dark-eyebrow">END OF SCREENING</span>
          <h1>{liveState?.forfeited ? (liveState.youForfeited ? <>You left<br />the match.</> : <>Your rival left.<br />You win.</>) : score > opponentScore ? <>A win<br />for your country.</> : score === opponentScore ? <>A draw<br />on the night.</> : <>The rival<br />takes this one.</>}</h1>
          <div className="result-score"><span><CountryFlag country={country} className="result-country-flag" />{country}</span><strong>{score} <i>—</i> {opponentScore}</strong><span><CountryFlag country={opponent} className="result-country-flag" />{opponent}</span></div>
          <p className="result-note">You got {correctCount} of 5 right and scored {score} speed points.{liveState?.forfeited && liveState.rated !== false && liveState.youForfeited ? " Leaving a ranked match counts as a loss." : ""}</p>
          <p className="result-rating-note">{liveState?.rated === false ? "Friendly match · ratings unchanged." : liveState?.ratingReason === "pair_limit" ? "This match was completed while the old repeat-opponent rating limit was active, so ratings did not change." : liveState?.forfeited && liveState.youForfeited ? "Your Elo loss was doubled for leaving the match." : ratingChange ? `Your Elo: ${ratingChange.before} → ${ratingChange.after} (${ratingChange.delta > 0 ? "+" : ""}${ratingChange.delta}).` : "Your match rating has been recorded."}</p>
          {roundResults.length > 0 && <section className="result-rounds" aria-label="Round-by-round answers"><h2>Round-by-round answers</h2>{roundResults.map((review) => <RoundReviewCard key={review.index} review={review} youCountry={country} opponentCountry={opponent} />)}</section>}
          {(rematchState === "opponent" || rematchState === "waiting") && <p className="rematch-notice" role="status">{rematchProposalText}</p>}
          {categoryPickerOpen && resultModeEdited && <p className="rematch-draft">Selected {selectedMode.name}. Click Rematch to propose this category.</p>}
          <div className="result-actions">
            <button className="button button-dark" onClick={() => void requestRematch()} disabled={(rematchState === "waiting" && !categoryRematchUpdatePending) || rematchState === "unavailable"}>{rematchState === "unavailable" ? "Rematch unavailable" : rematchState === "waiting" && !categoryRematchUpdatePending ? "Waiting for rival…" : rematchState === "opponent" && !categoryRematchUpdatePending ? `Accept ${modes.find((item) => item.id === pendingRematchMode)?.name ?? selectedMode.name} rematch` : categoryRematchUpdatePending ? `Request ${selectedMode.name} rematch` : "Rematch"}</button>
            <button className="button result-secondary" onClick={() => void startMatch()} disabled={isPairing}>{isPairing ? "Finding a rival…" : "Play another stranger"}</button>
            <button className="button result-secondary" onClick={() => void changeCategory()} disabled={isPairing}>{categoryPickerOpen ? "Close categories" : "Change category"}</button>
            <button className="button result-secondary" onClick={() => void shareResult()}>Share result</button>
            <button className="button result-secondary" onClick={shareResultToX}>Share to X</button>
          </div>
            {categoryPickerOpen && <section className="result-category-picker" aria-label="Choose a category for your rematch"><p>Choose a category, then request a rematch in that mode. Your rival must agree to the same category.</p><div className="result-category-grid">{modes.map((item) => <button key={item.id} className={`result-category-option ${mode === item.id ? "result-category-active" : ""}`} aria-pressed={mode === item.id} onClick={() => { void chooseResultCategory(item.id); trackAnalytics("mode_selected", { game_mode: item.id, selection_context: "rematch" }); }}><span aria-hidden="true">{item.emoji}</span><strong>{item.name}</strong><small>{item.descriptor}</small></button>)}</div></section>}
        </section>
      )}

      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}

      <footer className="site-footer">
        <div className="footer-brand"><BrandMark /><span>Cinema League</span></div>
        <p>Film data and backdrops are provided by TMDB.<br />This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <nav className="footer-links" aria-label="Contact and legal">
          <a href="mailto:contact@drepram.com">Contact</a>
          <a href="https://x.com/drepram" target="_blank" rel="noreferrer">X · @drepram ↗</a>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of use</Link>
          <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">About TMDB ↗</a>
        </nav>
      </footer>
    </main>
  );
}
