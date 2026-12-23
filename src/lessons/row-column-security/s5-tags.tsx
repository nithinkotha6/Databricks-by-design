"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { POLICY_AT, PolicyPlate, RedactionBar, TagLabel, UserPuck } from "../security-office";
import { ANALYST, FIRST_NAME, GROUP, maskedBy, PII, POLICY_FN, POLICY_SQL, ROWS, TAG_EMAIL, TAG_SSN, type PiiId, type Tags, type Who } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CodeCard } from "./scene";
import { useRcs } from "./store";
import { emailStrip, ssnColumn, ST_WIDE } from "./world";

/* Step 5 · Mechanism — Governed tags and ABAC policies: tag `pii` on two columns of two tables, then one policy masks every tagged column. */

const T = { end: 2400 } as const;

const READER_AT: readonly [number, number] = [9.6, 24.3];

/** The code on the cards: the tag statements for the columns tagged so far, and the policy once it is on. */
const tagLines = (tags: Tags): string[] => [...(tags.ssn ? TAG_SSN : []), ...(tags.ssn && tags.email ? [""] : []), ...(tags.email ? TAG_EMAIL : [])];
const policyLines = [...POLICY_FN, "", ...POLICY_SQL];

function useState5() {
  const who = useRcs((s) => s.who5);
  const tags = useRcs((s) => s.tags);
  const policy = useRcs((s) => s.policy);
  const masked = maskedBy(who, policy, tags);
  return { who, tags, policy, masked };
}

function Scene() {
  const { who, tags, policy, masked } = useState5();
  const email = emailStrip();
  const sees = (id: PiiId) => masked.includes(id);
  const items: PlateItem[] = [
    { id: "reader", at: [READER_AT[0], READER_AT[1], 0.9], dx: 14, dy: -22, factory: [FIRST_NAME[who].toUpperCase(), GROUP[who]], technical: [ANALYST[who].email.split("@")[0], GROUP[who]] },
    ...(policy
      ? [{ id: "policy", at: [POLICY_AT[0], POLICY_AT[1], 1.6], dx: 22, dy: -34, factory: ["POLICY PLATE", "MASK WHAT IS TAGGED pii"], technical: ["CREATE POLICY mask_pii", "ON CATALOG contoso"] } satisfies PlateItem]
      : []),
    ...(tags.ssn && policy
      ? [{ id: "ssn", at: [ssnColumn.c0 + 0.85, ssnColumn.r1, 0.2], dx: -20, dy: 62, factory: [sees("ssn") ? "SSN · MASKED" : "SSN · VISIBLE", "HR IS EXEMPT"], technical: ["employees.ssn", sees("ssn") ? "masked by mask_pii" : "EXCEPT hr-staff"] } satisfies PlateItem]
      : []),
    ...(tags.email && policy
      ? [{ id: "email", at: [email.c1 - 0.2, (email.r0 + email.r1) / 2, 0.2], dx: -70, dy: -66, factory: [sees("email") ? "EMAIL · MASKED" : "EMAIL · VISIBLE", "SAME POLICY"], technical: ["customers.email", sees("email") ? "masked by mask_pii" : "EXCEPT hr-staff"] } satisfies PlateItem]
      : []),
  ];
  const tagCard = tagLines(tags);
  return (
    <>
      <World>
        <UserPuck c={READER_AT[0]} r={READER_AT[1]} initials={ANALYST[who].initials} name={ANALYST[who].name} email={ANALYST[who].email} scale={1.5} />
        {tags.ssn && <TagLabel c={ssnColumn.c0 + 0.85} r={ssnColumn.r0 + 0.1} h={0.12} tag="pii" />}
        {tags.email && <TagLabel c={email.c1 - 0.2} r={(email.r0 + email.r1) / 2} h={0.06} tag="pii" />}
        {policy && <PolicyPlate c={POLICY_AT[0]} r={POLICY_AT[1]} text="mask where pii" />}
        {tags.ssn && policy && <RedactionBar f={ssnColumn} masked={who === "west"} cells={ROWS} />}
        {tags.email && policy && <RedactionBar f={email} masked={who === "west"} cells={1} text="********" />}
      </World>
      <AnchoredPlates station={ST_WIDE} items={items} />
      <Screen>
        {tagCard.length > 0 && <CodeCard x={40} y={164} w={290} title={["TAGS · GOVERNED TAG pii", "SQL · SET TAGS"]} lines={tagCard} />}
        {policy && <CodeCard x={340} y={164} w={300} title={["THE POLICY · ONE RULE FOR EVERY TAGGED COLUMN", "SQL · CREATE POLICY"]} lines={policyLines} />}
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { who, tags, policy, masked } = useState5();
  const set = useRcs((s) => s.set);
  const showMe = () => {
    set({ who5: "west", tags: { ssn: false, email: false }, policy: false });
    schedule(() => set({ tags: { ssn: true, email: false } }), 700);
    schedule(() => set({ tags: { ssn: true, email: true } }), 1700);
    schedule(() => set({ policy: true }), 2900);
    schedule(() => set({ who5: "hr" }), 4600);
  };
  const setTag = (id: PiiId, v: "pii" | "none") => set({ tags: { ...tags, [id]: v === "pii" } });
  const tagOptions = [
    { value: "none", label: "No tag" },
    { value: "pii", label: "pii" },
  ] as const;
  return (
    <>
      <MiniOverlay label={`Columns masked for ${FIRST_NAME[who]}`} value={`${masked.length} of ${PII.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Who>
          label="Who reads the tables"
          value={who}
          onChange={(v) => set({ who5: v })}
          options={[
            { value: "west", label: "West sales" },
            { value: "hr", label: "HR" },
          ]}
        />
        <ControlSegmented<"pii" | "none"> label="Tag: hr.employees.ssn" value={tags.ssn ? "pii" : "none"} onChange={(v) => setTag("ssn", v)} options={[...tagOptions]} />
        <ControlSegmented<"pii" | "none"> label="Tag: silver.customers.email" value={tags.email ? "pii" : "none"} onChange={(v) => setTag("email", v)} options={[...tagOptions]} />
        <ControlSegmented<"on" | "off">
          label="Policy mask_pii on the catalog"
          value={policy ? "on" : "off"}
          onChange={(v) => set({ policy: v === "on" })}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { who, tags, policy, masked } = useState5();
  const tagged = PII.filter((p) => tags[p.id]).length;
  const log = useTimedLog("s5", [
    { at: 1, line: "● Two tables, no tags, no policy: both columns are plain" },
    { at: 600, line: tagged ? `● ${tagged} of ${PII.length} columns tagged pii (SET TAGS)` : "● Tag a column to label it" },
    { at: 1200, line: policy ? `✓ Policy mask_pii on: ${masked.length} of ${tagged} tagged columns masked for ${FIRST_NAME[who]}` : "● No policy yet: tags alone mask nothing" },
  ]);
  const facts: Fact[] = [
    { id: "tagged", label: "Columns tagged pii", value: `${tagged} of ${PII.length}`, sub: "each column carries its own tag" },
    { id: "policy", label: "Policies written", value: policy ? 1 : 0, sub: policy ? "on catalog contoso" : "not created yet" },
    { id: "masked", label: `Masked for ${FIRST_NAME[who]}`, value: `${masked.length} of ${tagged}`, sub: who === "hr" && policy ? "hr-staff is in EXCEPT" : "tagged columns the policy covers" },
    { id: "rules", label: "Rules written per table", value: 0, sub: "the policy matches by tag" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST_WIDE,
  zone: "Tag policy",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "tables", label: "Two tables", at: 0 },
      { id: "tags", label: "Tag", at: 800 },
      { id: "policy", label: "Policy", at: 1600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["tag-label", "policy-plate", "redaction-bar", "table-bay"]), context: [] },
  realNames: REAL_NAMES[5],
};
