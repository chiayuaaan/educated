import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import type { DiscussionHistory } from "./discussion";
const themes = [
  {
    label: "Observation",
    match: /observ|look|notice|measure|evidence|观察|觀察|观察|证据|證據/i,
  },
  { label: "Curiosity", match: /curios|question|wonder|ask|好奇|问题|問題/i },
  {
    label: "Practice & revision",
    match: /practi|revis|attempt|mistak|repeat|fail|练习|練習|失敗|失败/i,
  },
  {
    label: "Listening & cooperation",
    match: /listen|cooperat|together|shared|another|倾听|傾聽|合作/i,
  },
  {
    label: "Reasoning",
    match: /reason|assum|demonstrat|conclu|explain|推理|假设|假設/i,
  },
];
export function compareDiscussion(
  members: ParticipantId[],
  history: DiscussionHistory,
) {
  const voices = members.flatMap((id) => {
    const person = getDiscussionParticipant(id),
      line = [...history].reverse().find((l) => l.speaker === id);
    return person && line ? [{ person, excerpt: line.content }] : [];
  });
  const guestLines = history.filter(
    (l) => l.speaker !== "user" && members.includes(l.speaker),
  );
  const difference =
    /\b(?:disagree|differ|however|whereas|not convinced|do not agree|don't agree)\b|\b(?:emphasis|approach|view|perspective) is (?:a little |slightly )?different\b|不同意|不赞同|不贊同/i;
  const agreement =
    /\b(?:agree|build on|share that view)\b|我同意|我赞同|我贊同/i;
  return {
    voices,
    sharedFocus: themes
      .filter((t) => voices.filter((v) => t.match.test(v.excerpt)).length >= 2)
      .map((t) => t.label),
    alignment: guestLines
      .filter((l) => !difference.test(l.content) && agreement.test(l.content))
      .slice(-4),
    differences: guestLines.filter((l) => difference.test(l.content)).slice(-4),
  };
}
