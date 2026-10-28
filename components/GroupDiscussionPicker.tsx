"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  discussionCategories,
  discussionParticipants,
  discussionTopics,
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import {
  discussionConfigKey,
  localScopeIssue,
  type DiscussionConfig,
} from "@/lib/discussion";
import { DiscussionPortrait } from "./DiscussionPortrait";
import Link from "next/link";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";
import "@/app/people/discussion/discussion.css";

export function GroupDiscussionPicker({ onClose }: { onClose: () => void }) {
  const { state } = useLearning();
  const newtonOpen = rewardUnlocked(state, "newton-study");
  const [members, setMembers] = useState<ParticipantId[]>([]);
  const [topicId, setTopicId] = useState<DiscussionConfig["topicId"]>("ideas");
  const [topic, setTopic] = useState<string>(discussionTopics[0].question);
  const [filter, setFilter] = useState<string>("Everyone");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [entering, setEntering] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  useEffect(() => {
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.body.style.overflow = prior;
      abort.current?.abort();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  function toggle(id: ParticipantId) {
    if (busy || entering) return;
    if (id === "isaac-newton" && !newtonOpen) {
      setError("Unlock Newton’s study in your collection to invite him.");
      return;
    }
    setError("");
    if (members.includes(id))
      setMembers((current) => current.filter((value) => value !== id));
    else if (members.length < 4) setMembers((current) => [...current, id]);
    else setError("Four guests is a full table. Remove someone to make room.");
  }
  async function start() {
    if (busy || entering || members.length < 2) return;
    const issue = localScopeIssue(topic);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    setError("");
    const config: DiscussionConfig = {
      version: 1,
      members,
      topicId,
      topic: topic.trim(),
    };
    const controller = new AbortController();
    abort.current = controller;
    const timeout = setTimeout(() => controller.abort("timeout"), 90_000);
    try {
      const response = await fetch("/api/discussion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...config, action: "prepare", history: [] }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || !data.ok)
        throw new Error(
          data.error || "The table couldn’t be prepared. Please try again.",
        );
      const room = crypto.randomUUID();
      sessionStorage.setItem(
        discussionConfigKey(room),
        JSON.stringify({ ...config, topic: data.topic }),
      );
      setEntering(true);
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      timer.current = setTimeout(
        () => router.push(`/people/discussion?room=${room}`),
        reduced ? 20 : 760,
      );
    } catch (reason) {
      if (controller.signal.reason === "timeout")
        setError("The check took too long. Please try again.");
      else if (reason instanceof Error && reason.name !== "AbortError")
        setError(
          reason.message.includes("storage")
            ? "Allow this tab’s local storage so your selected table can open."
            : reason.message,
        );
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={`discussion-picker ${entering ? "is-entering" : ""}`}
      aria-labelledby="discussion-picker-title"
      onCancel={(event) => {
        if (entering) event.preventDefault();
        else onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy && !entering)
          onClose();
      }}
    >
      <div className="discussion-picker__shell">
        <header className="discussion-picker__header">
          <div>
            <p className="discussion-eyebrow">
              GROUP DISCUSSION / YOUR INVITATION
            </p>
            <h2 id="discussion-picker-title">
              A meeting <em>across time.</em>
            </h2>
            <p>Choose 2–4 minds. Bring one good question.</p>
          </div>
          <button
            className="discussion-icon-button"
            aria-label="Close group selector"
            disabled={entering}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="discussion-picker__layout">
          <section
            className="discussion-roster"
            aria-label="Choose notable people"
          >
            <div
              className="discussion-category-tabs"
              aria-label="Filter people by category"
            >
              {["Everyone", ...discussionCategories].map((category) => (
                <button
                  key={category}
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
                >
                  {category === "Politics & society"
                    ? "Politics"
                    : category === "Science & discovery"
                      ? "Science"
                      : category === "Ideas & philosophy"
                        ? "Ideas"
                        : category === "Art & observation"
                          ? "Artists"
                          : category}
                </button>
              ))}
            </div>
            {!newtonOpen && (
              <Link
                className="learn-text-link"
                href="/collection?focus=newton-study"
              >
                Unlock Newton’s study · Collection ↗
              </Link>
            )}
            <div className="discussion-roster__scroll">
              {discussionCategories
                .filter(
                  (category) => filter === "Everyone" || filter === category,
                )
                .map((category, index) => (
                  <section
                    key={category}
                    className="discussion-roster__category"
                  >
                    <h3>
                      <span>
                        {String(
                          discussionCategories.indexOf(category) + 1,
                        ).padStart(2, "0")}
                      </span>
                      {category}
                      <i />
                    </h3>
                    <div>
                      {discussionParticipants
                        .filter((person) => person.category === category)
                        .map((person) => (
                          <button
                            key={person.id}
                            className={`discussion-person ${members.includes(person.id) ? "is-selected" : ""} ${person.id === "isaac-newton" && !newtonOpen ? "is-locked" : ""}`}
                            aria-pressed={members.includes(person.id)}
                            aria-label={`Select ${person.name}${person.contextOnly ? ", critical historical context only" : ""}`}
                            onClick={() => toggle(person.id)}
                            style={
                              {
                                "--person-accent": person.accent,
                              } as React.CSSProperties
                            }
                          >
                            <span className="discussion-person__portrait">
                              <DiscussionPortrait person={person} decorative />
                              <i>{members.includes(person.id) ? "✓" : "+"}</i>
                            </span>
                            <strong>{person.name}</strong>
                            <small>
                              {person.id === "isaac-newton" && !newtonOpen
                                ? "Locked · Collection ◇25"
                                : person.contextOnly
                                  ? "Critical history seat"
                                  : person.field}
                            </small>
                          </button>
                        ))}
                    </div>
                  </section>
                ))}
            </div>
          </section>
          <aside
            className="discussion-invitation"
            aria-label="Your table and discussion topic"
          >
            <div className="discussion-invitation__heading">
              <span className="discussion-eyebrow">YOUR TABLE</span>
              <span>{members.length} / 4 guests</span>
            </div>
            <div className="discussion-selected">
              {Array.from({ length: 4 }, (_, index) => {
                const person = getDiscussionParticipant(members[index]);
                return person ? (
                  <button
                    key={person.id}
                    aria-label={`Remove ${person.name}`}
                    onClick={() => toggle(person.id)}
                    title={person.name}
                  >
                    <DiscussionPortrait person={person} decorative />
                    <i>×</i>
                  </button>
                ) : (
                  <span
                    key={`empty-${index}`}
                    className="discussion-empty-seat"
                    aria-label="Empty seat"
                  >
                    +
                  </span>
                );
              })}
            </div>
            <p className="discussion-invitation__seat-note">
              Your own seat is already saved.
            </p>
            {members.includes("adolf-hitler") && (
              <p className="discussion-context-note">
                Hitler’s seat gives critical historical context in third person,
                not roleplay or invented personal opinions.
              </p>
            )}
            <label className="discussion-eyebrow" htmlFor="discussion-topic">
              ONE QUESTION TO BEGIN
            </label>
            <textarea
              id="discussion-topic"
              aria-label="Discussion topic"
              maxLength={180}
              disabled={busy || entering}
              rows={3}
              value={topic}
              onChange={(event) => {
                setTopic(event.target.value);
                setTopicId("custom");
                setError("");
              }}
              placeholder="What would you like to explore?"
            />
            <div
              className="discussion-topic-options"
              aria-label="Suggested discussion topics"
            >
              {discussionTopics.map((item) => (
                <button
                  key={item.id}
                  disabled={busy || entering}
                  aria-pressed={topicId === item.id}
                  onClick={() => {
                    setTopicId(item.id);
                    setTopic(item.question);
                    setError("");
                  }}
                  title={item.hint}
                >
                  {item.label}
                  <span>↗</span>
                </button>
              ))}
            </div>
            <p className="discussion-scope-note">
              Curiosity, creativity, learning, cooperation.
              <br />
              No sensitive debates or personal advice.
            </p>
            <div className="discussion-picker__error" role="status">
              {error}
            </div>
            <button
              className="discussion-start"
              disabled={
                members.length < 2 ||
                topic.trim().length < 5 ||
                busy ||
                entering
              }
              onClick={start}
            >
              <span>
                {busy
                  ? "Checking your table…"
                  : entering
                    ? "Your seat is ready…"
                    : members.length < 2
                      ? "Choose at least two guests"
                      : "Take my seat"}
              </span>
              <span>{busy ? "◌" : "↗"}</span>
            </button>
            <small className="discussion-simulation-note">
              An imagined meeting. Clearly labelled educational interpretations.
            </small>
          </aside>
        </div>
      </div>
      {entering && (
        <div className="discussion-entry" aria-live="polite">
          <span className="discussion-eyebrow">A SEAT AT THE TABLE</span>
          <div className="discussion-entry__guests">
            {members.map((id, index) => (
              <span
                key={id}
                style={
                  {
                    "--entry-index": index,
                    "--entry-count": members.length,
                  } as React.CSSProperties
                }
              >
                <DiscussionPortrait
                  person={getDiscussionParticipant(id)!}
                  decorative
                />
              </span>
            ))}
          </div>
          <div className="discussion-entry__table" />
          <p>Let’s hear a different perspective.</p>
        </div>
      )}
    </dialog>
  );
}
