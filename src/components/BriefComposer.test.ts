import assert from "node:assert/strict";
import { after, afterEach, test } from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import type { BriefRequest } from "./BriefComposer";

const dom = new JSDOM("<body></body>", { pretendToBeVisual: true });
const { window } = dom;
Object.defineProperties(globalThis, {
  window: { configurable: true, value: window },
  document: { configurable: true, value: window.document },
  navigator: { configurable: true, value: window.navigator },
  Element: { configurable: true, value: window.Element },
  Node: { configurable: true, value: window.Node },
  MutationObserver: { configurable: true, value: window.MutationObserver },
  requestAnimationFrame: { configurable: true, value: window.requestAnimationFrame.bind(window) },
  cancelAnimationFrame: { configurable: true, value: window.cancelAnimationFrame.bind(window) },
  HTMLElement: { configurable: true, value: window.HTMLElement },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
});
window.HTMLElement.prototype.scrollIntoView = () => {};

class TestSpeech {
  static current: TestSpeech;
  onresult?: (event: { results: { transcript: string }[][] }) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  aborted = false;
  start() { TestSpeech.current = this; }
  say(transcript: string) { this.onresult?.({ results: [[{ transcript }]] }); }
  stop() { this.onend?.(); }
  abort() { this.aborted = true; }
}

Object.assign(window, { isSecureContext: true, SpeechRecognition: TestSpeech });
const { createRoot } = await import("react-dom/client");
const { BriefComposer } = await import("./BriefComposer");
let root: ReturnType<typeof createRoot>;
afterEach(async () => { await act(() => root.unmount()); });
after(() => window.close());

function button(label: string) {
  const match = Array.from(document.querySelectorAll("button")).find(b =>
    (b.getAttribute("aria-label") || b.textContent)?.trim() === label);
  assert.ok(match, label);
  return match;
}
const click = (label: string) => act(async () => button(label).click());
const field = (id: string) => document.querySelector<HTMLTextAreaElement>("#" + id)!;
const answerTalk = "Talk — follow-up answer";
const idea = "Design a dashboard";

async function openQuestion(byVoice = false) {
  const requests: BriefRequest[] = [];
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(() => root.render(createElement(BriefComposer, {
    initialProblem: byVoice ? "" : idea, active: true, visitorLimit: 10, error: null,
    clearError() {}, onManual() {}, openSample() {},
    async onGenerate(request) {
      requests.push(request);
      return { kind: "question", title: "One more thing", answer: "Let’s narrow it down.", next: "Which task comes first?", points: [] };
    },
  })));
  if (byVoice) {
    await click("Talk — original question");
    await act(() => TestSpeech.current.say("design a dashboard"));
    await click("Done — original question");
  }
  await click("Show me what to try first");
  return requests;
}

test("dictation updates only the answer and waits for Continue, including on the next question", async () => {
  const requests = await openQuestion(true);
  const original = TestSpeech.current;
  await click(answerTalk);
  await act(() => original.say("late change to the prompt"));
  assert.ok(button("Talk — original question").disabled);
  assert.ok(button("Continue").disabled);
  assert.ok(button("I’m not sure").disabled);
  await act(() => TestSpeech.current.say("our"));
  await act(() => TestSpeech.current.say("our team"));
  await click("Done — follow-up answer");
  assert.equal(field("ux-idea").value, idea);
  assert.equal(field("planner-answer").value, "Our team");
  assert.equal(field("planner-answer").readOnly, false);
  await click(answerTalk);
  await act(() => TestSpeech.current.say("needs to see overdue tasks."));
  await click("Done — follow-up answer");
  assert.equal(requests.length, 0);
  await click("Continue");
  assert.equal(requests[0].idea, idea);
  assert.equal(requests[0].followUp?.answer, "Our team needs to see overdue tasks.");
  assert.equal(field("planner-answer").value, "");
  await click(answerTalk);
  await act(() => TestSpeech.current.say("check deadlines"));
  await click("Done — follow-up answer");
  assert.equal(field("planner-answer").value, "Check deadlines");
});

test("browsers without recognition keep an editable follow-up and keyboard guidance", async () => {
  Object.assign(window, { SpeechRecognition: undefined });
  try {
    await openQuestion();
    assert.equal(document.querySelector('button[aria-controls="planner-answer"]'), null);
    assert.equal(field("planner-answer").readOnly, false);
    assert.match(document.getElementById("answer-feedback")!.textContent, /keyboard/);
    await click("Continue");
    assert.equal(document.activeElement, field("planner-answer"));
    assert.match(document.getElementById("answer-feedback")!.textContent, /Add a detail/);
  } finally {
    Object.assign(window, { SpeechRecognition: TestSpeech });
  }
});

test("a blocked mic leaves the answer editable and leaving the question ignores late speech", async () => {
  await openQuestion();
  await click(answerTalk);
  await act(() => {
    TestSpeech.current.onerror?.({ error: "not-allowed" });
    TestSpeech.current.stop();
  });
  assert.match(document.getElementById("answer-feedback")!.textContent, /access is blocked/);
  assert.equal(document.getElementById("draft-feedback")!.textContent, "");
  assert.equal(field("planner-answer").readOnly, false);
  await click(answerTalk);
  const session = TestSpeech.current;
  await act(() => session.say("plan my week"));
  await click("Edit my question");
  assert.ok(session.aborted);
  await act(() => session.say("late transcript"));
  assert.equal(field("ux-idea").value, idea + "\n\nPlan my week");
});
