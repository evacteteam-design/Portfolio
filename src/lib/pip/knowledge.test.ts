import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEGACY_IDS, localAnswer as answer, TOPICS, TOPIC_NOTES, topicsMentionedIn } from "./knowledge";

describe("Pip's knowledge", () => {
  it("answers each topic's own question with its distinct building", () => {
    assert.equal(TOPICS.length, 22);
    assert.equal(new Set(TOPICS.map((topic) => TOPIC_NOTES[topic.id].reply)).size, TOPICS.length);
    for (const topic of TOPICS) {
      const result = answer(topic.q);
      assert.equal(result.primary_star, topic.id);
      assert.equal(result.reply, TOPIC_NOTES[topic.id].reply);
    }
  });

  it("gives every child topic a real parent hub", () => {
    const hubs = new Set(TOPICS.filter((topic) => !topic.parent).map((topic) => topic.id));
    assert.equal(hubs.size, 6);
    for (const topic of TOPICS) assert.ok(!topic.parent || hubs.has(topic.parent), topic.id);
    for (const target of Object.values(LEGACY_IDS)) assert.ok(TOPICS.some((topic) => topic.id === target));
  });

  it("answers professional questions and routes unknown or private requests to contact", () => {
    assert.equal(answer("How does Akhil address accessibility problems?").primary_star, "accessibility");
    assert.equal(answer("What is UX Architect?").primary_star, "ux-architect");
    assert.match(answer("Tell me about Systech experience").reply, /Systech/);
    assert.equal(answer("How can I contact Akhil?").intent, "hiring_fit");
    assert.equal(answer("What is his salary?").intent, "off_limits");
    assert.equal(answer("What is his favorite movie?").intent, "unknown");
  });

  it("answers general questions, shares public contact details and keeps topics ahead of small talk", () => {
    for (const q of ["hi", "Hello!", "thanks", "what is Pip?", "tell me about yourself", "where is he located?", "is he open to remote work?", "what tools does he use"]) {
      assert.notEqual(answer(q).reply, answer("What is his favorite movie?").reply, q);
    }
    assert.match(answer("What is his email?").reply, /akhil\.vang@gmail\.com/);
    assert.match(answer("phone number?").reply, /341\) 345-7337/);
    assert.match(answer("Is he on LinkedIn?").reply, /linkedin\.com\/in\/akvanga/);
    assert.match(answer("where does he live").reply, /Sacramento/);
    assert.equal(answer("hi").highlight_stars.length, 0);
    assert.equal(answer("hi, what did Akhil do at United Airlines?").primary_star, "united");
    assert.equal(answer("What is his home address?").intent, "off_limits");
    assert.deepEqual(Object.keys(TOPIC_NOTES).filter((id) => id in LEGACY_IDS), []);
  });

  it("answers the basic about-Akhil questions without falling back and keeps specific topics ahead of overviews", () => {
    const none = answer("What is his favorite movie?").reply;
    for (const q of ["what does Akhil do", "where did he study", "what projects has he done", "where has he worked", "can he work remotely", "what are his skills", "does he have a resume", "what does Pip stand for"]) {
      assert.notEqual(answer(q).reply, none, q);
    }
    assert.match(answer("what does Pip stand for").reply, /Personal Intelligence Probe/);
    assert.equal(answer("where did he study").primary_star, "education");
    assert.equal(answer("what has he worked on at Quest").primary_star, "quest");
    assert.equal(answer("any case study on Axiom").primary_star, "axiom-hub");
    assert.doesNotMatch(answer("what is his salary").reply, /address/);
  });

  it("recognizes contracted questions about Pip", () => {
    for (const q of ["whats pip", "what's pip?", "what’s pip?"]) {
      assert.match(answer(q).reply, /Personal Intelligence Probe/, q);
    }
    assert.match(answer("whats pip stand for").reply, /Pip stands for Personal Intelligence Probe/);
  });

  it("distinguishes Pip's world from Akhil's games", () => {
    for (const q of ["tell me about this game or world", "what is this game?", "tell me about Pip's world"]) {
      assert.match(answer(q).reply, /interactive 3D world/, q);
      assert.doesNotMatch(answer(q).reply, /Aion/, q);
    }
    assert.match(answer("what games does Akhil play?").reply, /Aion 2/);
    assert.match(answer("tell me about this game Aion").reply, /Aion 2/);
    assert.match(answer("what does Pip stand for in this game?").reply, /Pip stands for/);
  });

  it("explains Pip, its capabilities and its controls", () => {
    assert.match(answer("whos pip?").reply, /Personal Intelligence Probe/);
    assert.match(answer("who made Pip?").reply, /created for Akhil Vanga's portfolio/);
    assert.match(answer("are you an AI?").reply, /built-in notes rather than generating answers with an AI model/);
    assert.match(answer("what can I ask you?").reply, /ask me about his work/i);
    assert.match(answer("what does Pip do?").reply, /guides visitors through Akhil's portfolio/);
    for (const q of ["how do I play?", "how do I fly?"]) assert.match(answer(q).reply, /hold the sky to fly/i, q);
    assert.match(answer("how do I zoom?").reply, /pinch to zoom/i);
    for (const q of ["what are the buildings?", "how do I discover topics?"]) assert.match(answer(q).reply, /labeled building is a topic/i, q);
    assert.match(answer("what are the creatures?").reply, /zodiac/i);
    assert.match(answer("how do I play Aion?").reply, /Aion 2/);
    assert.doesNotMatch(answer("who made this game Aion?").reply, /created for Akhil Vanga's portfolio/);
  });

  it("keeps employers, location and Quest accessibility questions distinct", () => {
    assert.match(answer("where does Akhil work?").reply, /United Airlines/);
    assert.match(answer("where does he work?").reply, /Quest Diagnostics/);
    assert.match(answer("where does Akhil live?").reply, /Sacramento/);
    assert.equal(answer("where does Akhil work at United?").primary_star, "united");
    const quest = answer("tell me about Quest accessibility");
    assert.match(quest.reply, /Quest Diagnostics/);
    assert.match(quest.reply, /accessibility in general/i);
    assert.match(quest.reply, /do not specify which methods.*Quest/i);
    assert.deepEqual(Array.from(quest.highlight_stars), ["quest", "accessibility"]);
    assert.equal(answer("tell me about accesibility").primary_star, "accessibility");
    assert.equal(answer("what is his home address at Quest?").intent, "off_limits");
  });

  it("finds the topics a reply mentions in the order they appear", () => {
    assert.deepEqual(topicsMentionedIn("Quest came after United Airlines.", "").slice(0, 2), ["quest", "united"]);
    assert.deepEqual(topicsMentionedIn("Nothing here.", "tell me about gaming"), ["gaming"]);
  });
});
