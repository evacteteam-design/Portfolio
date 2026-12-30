import assert from "node:assert/strict";
import { test } from "node:test";
import { assessIntake } from "./planner-intake";
import { buildUXSystemPrompt, plannerResponseSchema, readPlannerResponse } from "./ux-architect";
import { isUXArchitectureResponse } from "@/types/ux-architect";
import { isSystemDesign } from "@/types/system-design";
import { workingPlan } from "./working-plan";
import { recordingProblem, studioExample, systemExamples } from "./system-guide";
import { mermaid, systemLayout } from "./system-layout";
import { toMarkdown } from "./brief-presentation";
import { relatedTransfer, remapScreens } from "./prototype-trace";

for (const [idea, expected] of [
  [recordingProblem, "architecture"],
  ["As a system architect, diagram how the backend of our existing dashboard connects to billing.", "architecture"],
  ["Design a system using our existing tools to sync stock. No new software.", "architecture"],
  ["Give me a system diagram for the new loan portal, no screens.", "architecture"],
  ["Design an approval UI and its backend architecture, with the data flow.", "combined"],
  ["Prototype a returns screen and show the system design for handling duplicate reports.", "combined"],
  ["Create an interactive prototype for daily tasks and progress. No diagram.", "prototype"],
  ["Design a screen to check warehouse inventory.", "prototype"],
  ["Build an interactive prototype for inventory. Only a working prototype, no system diagram.", "prototype"],
  ["Create a billing dashboard without an architecture diagram.", "prototype"],
  ["Build a checkout screen. Do not include a backend diagram.", "prototype"],
  ["Design a mobile app for receipts. Skip the data-flow diagram.", "prototype"],
  ["Give me an analytics dashboard, no API diagram.", "prototype"],
  ["Design a refund prototype and a system diagram.", "combined"],
  ["Design a system diagram for refund tracking. No prototype.", "architecture"],
  ["I'm a deployment engineer. Our webhook creates duplicate tickets on retries. How do we roll back?", "technical"],
  ["As a product manager, why did retention drop 15% last week?", "answer"],
  ["As a product owner, how do we prioritize late orders? Process only.", "process"],
  ["I manage the team. What is system design?", "answer"],
  ["As an architect, what's the difference between a system design diagram and a process flow?", "answer"],
  ["I need a prototype for a checkout address form and a diagram of the services behind it.", "combined"],
  ["Compare the tradeoffs of a queue and a synchronous architecture for our support team.", "auto"],
  ["My kid is not listening, what can I do?", "outside"],
]) test("Planner intent: " + idea, () => {
  const route = assessIntake({ idea });
  assert.equal(route.reply?.kind ?? route.direction, expected);
});

test("resource lists ask for the missing outcome once, without assuming a UI", () => {
  for (const idea of ["I have audio and Claude.", "I have audio, Claude. Build a better architecture."]) {
    const first = assessIntake({ idea });
    assert.equal(first.reply?.kind, "question");
    const followUp = { question: first.reply!.next, answer: "Produce reviewed summaries from recordings" };
    assert.deepEqual(assessIntake({ idea, followUp }), { direction: "architecture" });
    assert.equal(assessIntake({ idea, followUp: { ...followUp, answer: "Not sure" } }).reply?.kind, "answer");
  }
  assert.equal(assessIntake({ idea: recordingProblem, materials: ["contact@example.com"] }).reply?.kind, "private");
});

const [audio, refund] = systemExamples.map(e => e.plan);
test("combined responses bind each screen state to an existing transfer and retain old imports", () => {
  const schema = JSON.stringify(plannerResponseSchema("combined"));
  assert.match(schema, /"trace"/);
  assert.doesNotMatch(JSON.stringify(plannerResponseSchema("prototype")), /"trace"/);
  const original = structuredClone(refund);
  const screen = original.wireframes[2];
  screen.trace = { action: 2, failure: 3, timeout: 4, result: 6 };
  const parse = () => readPlannerResponse({ reply: { ...original, kind:"combined" } }, "combined", false)?.result;
  const parsed = parse()!;
  assert.deepEqual(parsed.wireframes[2].trace, screen.trace);
  assert.equal(relatedTransfer(parsed.system!, parsed.wireframes[2], "timeout"), 3);
  screen.trace.timeout = 999;
  const legacy = parse()!;
  assert.equal(legacy.wireframes[2].trace, undefined);
  assert.equal(relatedTransfer(legacy.system!, legacy.wireframes[2], "action"), 4);
  const system = parsed.system!;
  const shifted = remapScreens(parsed.wireframes, system, {...system, links:system.links.slice(1)});
  assert.equal(shifted[2].trace?.action, 1);
  assert.equal(shifted[2].trace?.result, 5);
  assert.equal(remapScreens(parsed.wireframes, system, {...system, links:system.links.slice(2)})[2].trace, undefined);
});

test("diagram badges stay separated for repeated requests, callbacks and dense fan-outs", () => {
  const paths = [
    [[0,1],[1,2],[2,1],[1,0],[0,1],[1,2],[2,1],[1,0]],
    Array.from({length:12},(_,i) => [i%2,1-i%2]),
    [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,5],[0,2],[0,3],[0,4],[2,0],[4,0]],
  ];
  for (const pairs of paths) {
    const nodes = refund.system!.nodes.slice(0,Math.max(...pairs.flat())+1);
    const links = pairs.map(([a,b],i) => ({ ...refund.system!.links[0], from:nodes[a].id, to:nodes[b].id, action:"Transfer "+i }));
    for (const narrow of [true,false]) {
      const graph = systemLayout({...refund.system!,nodes,links},narrow);
      for (const [i,{tag}] of graph.links.entries()) {
        assert.ok(tag.x >= 16 && tag.x <= graph.width-16 && tag.y >= 16 && tag.y <= graph.height-16);
        for (const n of graph.nodes) assert.ok(tag.x <= n.x-16 || tag.x >= n.x+n.w+16 || tag.y <= n.y-16 || tag.y >= n.y+n.h+16);
        for(const {tag:b} of graph.links.slice(i+1)) assert.ok(Math.hypot(tag.x-b.x,tag.y-b.y)>=32);
      }
    }
  }
});
test("screen references survive export and cannot point outside an imported diagram", () => {
  const plan = structuredClone(studioExample);
  assert.match(toMarkdown(plan), /Action 5 .*Failure 6 .*Timeout 7 .*Result 8/);
  plan.wireframes[1].trace!.timeout = 9;
  assert.equal(isUXArchitectureResponse(plan), false);
});

test("architect and app plans round trip through the AI response reader and exports", () => {
  for (const plan of [audio, refund, studioExample]) {
    assert.ok(isUXArchitectureResponse(plan));
    const systemOnly = plan.platform === "System design";
    const kind = systemOnly ? "architecture" : "combined";
    const reply: Record<string, unknown> = { ...plan, kind };
    if (systemOnly) for (const field of ["platform","wireframes","personas","journey"]) delete reply[field];
    for (const mode of ["auto",kind] as const) {
      const parsed = readPlannerResponse({ reply }, mode, false);
      assert.ok(parsed?.result);
      assert.deepEqual(parsed.result.system, plan.system);
      assert.equal(parsed.result.wireframes.length, plan.wireframes.length);
      assert.ok(isUXArchitectureResponse(JSON.parse(JSON.stringify(parsed.result))));
      assert.match(toMarkdown(parsed.result), /System design/);
      assert.ok(toMarkdown(parsed.result).includes(plan.system!.links[0].recovery));
    }
    assert.equal(readPlannerResponse({reply}, "prototype", false), null);
    assert.equal(readPlannerResponse({reply:{...reply, system:undefined}}, "auto", false), null);
  }
});

test("architecture generation excludes UI contracts, including persona and screen instructions", () => {
  const schema = JSON.stringify(plannerResponseSchema("architecture"));
  assert.doesNotMatch(schema, /"wireframes"|"personas"|"journey"/);
  assert.match(schema, /"system"/);
  assert.doesNotMatch(buildUXSystemPrompt("Recommend","architecture"), /workspace data blocks/);
  assert.match(JSON.stringify(plannerResponseSchema("combined")), /"wireframes"/);
});

test("a graph needs valid connections, distinct components and recovery instructions", () => {
  const graph = audio.system!;
  const link = graph.links[0];
  for (const invalid of [{...link,from:"unknown"}, {...link,to:link.from}, {...link,recovery:""}]) {
    assert.equal(isSystemDesign({...graph, links:[invalid,...graph.links.slice(1)]}),false);
  }
  assert.equal(isSystemDesign({...graph, links:graph.links.slice(1)}), false);
  assert.equal(isSystemDesign({...graph, links:[...graph.links,link]}), false);
  assert.equal(isSystemDesign({...graph, nodes:[...graph.nodes,graph.nodes[0]]}),false);
  assert.equal(isSystemDesign({...graph, links:[...graph.links,{...link,from:link.to,to:link.from}]}),true);
});

test("built-in fallback is editable and respects tool availability", () => {
  const plan = workingPlan("I have audio and Claude to summarize recordings.", {}, "Recommend", "", "", "architecture");
  assert.ok(isUXArchitectureResponse(plan));
  assert.equal(plan.wireframes.length,0);
  assert.equal(plan.system!.nodes.find(n=>n.label==="Claude")?.status,"Reuse");
  assert.doesNotMatch(JSON.stringify(plan),/Jira|Drive recordings/);
  const generic = workingPlan("We use Postgres and Redis. Design a system for stock checks.", {}, "Recommend", "", "", "architecture");
  assert.ok(isUXArchitectureResponse(generic));
  assert.match(generic.system!.summary,/editable/);
});

test("desktop and mobile layouts preserve branches, callbacks and safe download labels", () => {
  const graph = structuredClone(refund.system!);
  graph.nodes[0].label = 'Input"] --> bad["injection';
  assert.doesNotMatch(mermaid(graph),/--> bad/);
  for (const narrow of [true,false]) {
    const layout = systemLayout(graph,narrow);
    assert.equal(layout.links.length,graph.links.length);
    for (const {tag,path} of layout.links) {
      assert.doesNotMatch(path,/NaN|Infinity/);
      assert.ok(tag.x > 0 && tag.x < layout.width && tag.y > 0 && tag.y < layout.height);
      assert.ok(!layout.nodes.some(n=>tag.x>=n.x && tag.x<=n.x+n.w && tag.y>=n.y && tag.y<=n.y+n.h));
    }
  }
});

test("mobile playback puts the selected endpoints together even for a coordinator with many callbacks", () => {
  const graph = structuredClone(audio.system!);
  const transfers = [[0,1],[1,2],[2,1],[1,3],[3,1],[1,4],[4,1],[1,5]];
  graph.links = transfers.map(([a,b],i)=>({
    ...graph.links[0], from:graph.nodes[a].id, to:graph.nodes[b].id, action:"Transfer "+i,
  }));
  assert.ok(isSystemDesign(graph));
  for (const [i,link] of graph.links.entries()) {
    const view=systemLayout(graph,true,i);
    assert.deepEqual(view.nodes.map(n=>n.id),[link.from,link.to]);
    assert.equal(view.links.length,1);
    assert.ok(view.links[0].tag.y>view.nodes[0].y+view.nodes[0].h);
    assert.ok(view.links[0].tag.y<view.nodes[1].y);
  }
  for (const narrow of [true,false]) {
    const all=systemLayout(graph,narrow).links;
    assert.equal(all.length,transfers.length);
    all.forEach(({tag},i)=>all.slice(0,i).forEach(({tag:other})=>
      assert.ok(Math.hypot(tag.x-other.x,tag.y-other.y)>26)));
  }
});
