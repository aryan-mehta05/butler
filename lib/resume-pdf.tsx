import "server-only";

import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { PDFParse } from "pdf-parse";
import type { JSX, ReactNode } from "react";
import type {
  ResumeContent,
  ResumeEducationEntry,
  ResumeEntry,
  ResumeProjectEntry,
} from "@/types";

// Server-only resume PDF renderer (feature 08 / 08b). Reproduces the project's
// resume template: centered name + contact line, ruled ALL-CAPS section titles,
// categorized technical skills, entries with a bold org / italic title and a
// right-aligned date range, and bullet lists. Single dense A4 page.
//
// NOTE ON COLORS: this is a generated DOCUMENT, not app UI — @react-pdf has its
// own rendering engine with no access to the app's CSS design tokens, and only
// accepts literal color values. The app's "no hardcoded hex" rule targets the
// React/Tailwind UI; these literals are the resume's print palette (near-black
// body, navy section headers matching the template, blue contact links).
const COLORS = {
  text: "#1a1a1a",
  muted: "#404040",
  heading: "#1f4e79",
  link: "#0b66c2",
  rule: "#1f4e79",
};

// Density presets (08b): "normal" is already tight; "compact"/"ultra" step down
// the spacing + font within readable limits so auto-fit can collapse a resume
// onto one page without the user trimming content.
export type Density = "normal" | "compact" | "ultra";
export const DENSITIES: Density[] = ["normal", "compact", "ultra"];

type Metrics = {
  fontSize: number;
  lineHeight: number;
  padY: number;
  padX: number;
  sectionTop: number;
  titleSize: number;
  titleMb: number;
  entryMb: number;
  bulletTop: number;
  nameSize: number;
  contactSize: number;
  datesSize: number;
};

const METRICS: Record<Density, Metrics> = {
  normal: {
    fontSize: 9.5, lineHeight: 1.2, padY: 24, padX: 32, sectionTop: 6,
    titleSize: 10.5, titleMb: 3, entryMb: 3.5, bulletTop: 1.4,
    nameSize: 18, contactSize: 8.5, datesSize: 9,
  },
  compact: {
    fontSize: 9, lineHeight: 1.16, padY: 20, padX: 30, sectionTop: 5,
    titleSize: 10, titleMb: 2.5, entryMb: 3, bulletTop: 1.1,
    nameSize: 17, contactSize: 8.5, datesSize: 8.5,
  },
  ultra: {
    fontSize: 8.5, lineHeight: 1.12, padY: 16, padX: 28, sectionTop: 4,
    titleSize: 9.5, titleMb: 2, entryMb: 2.5, bulletTop: 0.9,
    nameSize: 16, contactSize: 8, datesSize: 8,
  },
};

function stylesFor(density: Density) {
  const m = METRICS[density];
  return StyleSheet.create({
    page: {
      fontFamily: "Helvetica",
      fontSize: m.fontSize,
      lineHeight: m.lineHeight,
      color: COLORS.text,
      paddingTop: m.padY,
      paddingBottom: m.padY,
      paddingHorizontal: m.padX,
    },
    header: { marginBottom: 2 },
    name: {
      fontFamily: "Helvetica-Bold",
      fontSize: m.nameSize,
      lineHeight: 1.15,
      textAlign: "center",
      color: COLORS.text,
      marginBottom: 3,
    },
    contact: {
      fontSize: m.contactSize,
      lineHeight: 1.2,
      textAlign: "center",
      color: COLORS.link,
    },
    section: { marginTop: m.sectionTop },
    sectionTitle: {
      fontFamily: "Helvetica-Bold",
      fontSize: m.titleSize,
      color: COLORS.heading,
      borderBottomWidth: 0.8,
      borderBottomColor: COLORS.rule,
      paddingBottom: 2,
      marginBottom: m.titleMb,
    },
    body: { fontSize: m.fontSize },
    entry: { marginBottom: m.entryMb },
    entryHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
    },
    entryLine: { fontSize: m.fontSize, flex: 1, paddingRight: 8 },
    // Full-width header line for entries without a right-aligned date (projects).
    // No flex: flex-grow in a column container collapses the box and overlaps.
    fullLine: { fontSize: m.fontSize },
    dates: { fontSize: m.datesSize, color: COLORS.muted },
    bold: { fontFamily: "Helvetica-Bold" },
    italic: { fontFamily: "Helvetica-Oblique" },
    bulletRow: { flexDirection: "row", marginTop: m.bulletTop },
    bulletGlyph: { width: 9, fontSize: m.fontSize },
    bulletText: { flex: 1, fontSize: m.fontSize },
    skillRow: { flexDirection: "row", marginTop: m.bulletTop },
    skillText: { flex: 1, fontSize: m.fontSize },
  });
}

type Styles = ReturnType<typeof stylesFor>;

function Section({
  s,
  title,
  children,
}: {
  s: Styles;
  title: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

function BulletList({ s, items }: { s: Styles; items: string[] }): JSX.Element {
  return (
    <View>
      {items.map((item, i) => (
        <View key={i} style={s.bulletRow}>
          <Text style={s.bulletGlyph}>•</Text>
          <Text style={s.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

// "Bold org | italic title | location" left side + right-aligned dates.
function RoleEntry({ s, entry }: { s: Styles; entry: ResumeEntry }): JSX.Element {
  return (
    <View style={s.entry} wrap={false}>
      <View style={s.entryHeaderRow}>
        <Text style={s.entryLine}>
          <Text style={s.bold}>{entry.org}</Text>
          {entry.title ? <Text>{"  |  "}</Text> : null}
          {entry.title ? <Text style={s.italic}>{entry.title}</Text> : null}
          {entry.location ? <Text>{`  |  ${entry.location}`}</Text> : null}
        </Text>
        {entry.dateRange ? <Text style={s.dates}>{entry.dateRange}</Text> : null}
      </View>
      <BulletList s={s} items={entry.bullets} />
    </View>
  );
}

function ProjectEntry({
  s,
  entry,
}: {
  s: Styles;
  entry: ResumeProjectEntry;
}): JSX.Element {
  const meta = [entry.link, entry.technologies].filter(Boolean).join("  |  ");
  return (
    <View style={s.entry} wrap={false}>
      <Text style={s.fullLine}>
        <Text style={s.bold}>{entry.name}</Text>
        {meta ? <Text>{`  |  ${meta}`}</Text> : null}
      </Text>
      <BulletList s={s} items={entry.bullets} />
    </View>
  );
}

function EducationEntry({
  s,
  entry,
}: {
  s: Styles;
  entry: ResumeEducationEntry;
}): JSX.Element {
  return (
    <View style={s.entry} wrap={false}>
      <View style={s.entryHeaderRow}>
        <Text style={s.entryLine}>
          <Text style={s.bold}>{entry.institution}</Text>
          {entry.degreeField ? <Text>{"  |  "}</Text> : null}
          {entry.degreeField ? (
            <Text style={s.italic}>{entry.degreeField}</Text>
          ) : null}
          {entry.location ? <Text>{`  |  ${entry.location}`}</Text> : null}
        </Text>
        {entry.dateRange ? <Text style={s.dates}>{entry.dateRange}</Text> : null}
      </View>
      {entry.coursework.length > 0 ? (
        <View style={s.bulletRow}>
          <Text style={s.bulletGlyph}>•</Text>
          <Text style={s.bulletText}>
            <Text style={s.bold}>Coursework: </Text>
            {entry.coursework.join(", ")}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function ResumeDocument({
  content,
  density,
}: {
  content: ResumeContent;
  density: Density;
}): JSX.Element {
  const s = stylesFor(density);
  const experience = content.experience.filter(
    (e) => e.include && (e.org || e.title || e.bullets.length > 0),
  );
  const projects = content.projects.filter(
    (p) => p.include && (p.name || p.bullets.length > 0),
  );
  const leadership = content.leadership.filter(
    (l) => l.include && (l.org || l.title || l.bullets.length > 0),
  );
  const education = content.education.filter(
    (e) => e.include && (e.institution || e.degreeField),
  );
  const skills = content.skills.filter((c) => c.items.length > 0);

  return (
    <Document>
      <Page size="A4" style={s.page} wrap>
        <View style={s.header}>
          <Text style={s.name}>{content.header.fullName || "Your Name"}</Text>
          {content.header.contacts.length > 0 ? (
            <Text style={s.contact}>{content.header.contacts.join("  |  ")}</Text>
          ) : null}
        </View>

        {content.summary.trim() ? (
          <Section s={s} title="Professional Summary">
            <Text style={s.body}>{content.summary.trim()}</Text>
          </Section>
        ) : null}

        {skills.length > 0 ? (
          <Section s={s} title="Technical Skills">
            {skills.map((cat, i) => (
              <View key={i} style={s.skillRow}>
                <Text style={s.bulletGlyph}>•</Text>
                <Text style={s.skillText}>
                  <Text style={s.bold}>{`${cat.label}: `}</Text>
                  {cat.items.join(", ")}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        {experience.length > 0 ? (
          <Section s={s} title="Professional Experience">
            {experience.map((e) => (
              <RoleEntry key={e.id} s={s} entry={e} />
            ))}
          </Section>
        ) : null}

        {projects.length > 0 ? (
          <Section s={s} title="Projects">
            {projects.map((p) => (
              <ProjectEntry key={p.id} s={s} entry={p} />
            ))}
          </Section>
        ) : null}

        {leadership.length > 0 ? (
          <Section s={s} title="Leadership">
            {leadership.map((l) => (
              <RoleEntry key={l.id} s={s} entry={l} />
            ))}
          </Section>
        ) : null}

        {education.length > 0 ? (
          <Section s={s} title="Education">
            {education.map((e) => (
              <EducationEntry key={e.id} s={s} entry={e} />
            ))}
          </Section>
        ) : null}
      </Page>
    </Document>
  );
}

export async function renderResumePdf(
  content: ResumeContent,
  opts: { density?: Density } = {},
): Promise<Buffer> {
  const density = opts.density ?? "normal";
  return renderToBuffer(<ResumeDocument content={content} density={density} />);
}

// Page count of a rendered PDF — drives the single-page badge + auto-fit loop.
// Reuses pdf-parse v2 (already a serverExternalPackage); getInfo() reads doc
// metadata (`total` = page count) without full text extraction.
export async function countPages(buffer: Buffer): Promise<number> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const info = await parser.getInfo();
    return info.total > 0 ? info.total : 1;
  } finally {
    await parser.destroy();
  }
}
