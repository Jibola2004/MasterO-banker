export interface ParsedSubtopic {
  name: string;
  tags: string[]; // Deduplicated tags for THIS subtopic; duplicates across subtopics are preserved
}

export interface ParsedTopic {
  name: string;
  tags: string[];
  subtopics: ParsedSubtopic[];
}

export interface ParsedSection {
  name: string;
  topics: ParsedTopic[];
}

const normalizeKey = (value: string): string =>
  value.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Extracts #hashtags from a line and returns the clean title + normalized tags.
 */
function extractTitleAndTags(rawLine: string): { title: string; tags: string[] } {
  const tagMatches = rawLine.match(/#([a-zA-Z0-9_-]+)/g) || [];
  const tags = Array.from(
    new Set(tagMatches.map((t) => t.replace(/^#/, '').trim().toLowerCase()))
  );

  // Remove hashtags from the title text and normalize whitespace
  const title = rawLine
    .replace(/#([a-zA-Z0-9_-]+)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { title, tags };
}

/**
 * Parses syllabus text into a deduplicated hierarchy:
 * Section -> Topic -> Subtopic -> Tags[]
 */
export function parseSyllabusTemplate(rawText: string): ParsedSection[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const sectionMap = new Map<
    string,
    {
      name: string;
      topicMap: Map<
        string,
        {
          name: string;
          tags: Set<string>;
          subtopicMap: Map<string, { name: string; tags: Set<string> }>;
        }
      >;
    }
  >();

  let currentSectionKey: string | null = null;
  let currentTopicKey: string | null = null;

  for (const line of lines) {
    // 1. Match "Section ..." (e.g., "Section I: Number and Numeration")
    if (/^Section\b/i.test(line)) {
      const { title } = extractTitleAndTags(line);
      const secKey = normalizeKey(title);

      if (!sectionMap.has(secKey)) {
        sectionMap.set(secKey, {
          name: title,
          topicMap: new Map(),
        });
      }

      currentSectionKey = secKey;
      currentTopicKey = null;
      continue;
    }

    // 2. Match "Topic: ..."
    if (/^Topic\s*:/i.test(line)) {
      if (!currentSectionKey) {
        const defaultSec = 'General Section';
        currentSectionKey = normalizeKey(defaultSec);
        if (!sectionMap.has(currentSectionKey)) {
          sectionMap.set(currentSectionKey, {
            name: defaultSec,
            topicMap: new Map(),
          });
        }
      }

      const contentAfterPrefix = line.replace(/^Topic\s*:/i, '').trim();
      const { title, tags } = extractTitleAndTags(contentAfterPrefix);
      const topicKey = normalizeKey(title);

      const sectionEntry = sectionMap.get(currentSectionKey)!;
      if (!sectionEntry.topicMap.has(topicKey)) {
        sectionEntry.topicMap.set(topicKey, {
          name: title,
          tags: new Set(tags),
          subtopicMap: new Map(),
        });
      } else {
        const existingTopic = sectionEntry.topicMap.get(topicKey)!;
        tags.forEach((t) => existingTopic.tags.add(t));
      }

      currentTopicKey = topicKey;
      continue;
    }

    // 3. Match "Subtopic: ..."
    if (/^Subtopic\s*:/i.test(line)) {
      if (!currentSectionKey || !currentTopicKey) {
        throw new Error(`Orphaned subtopic found before a Section/Topic: "${line}"`);
      }

      const contentAfterPrefix = line.replace(/^Subtopic\s*:/i, '').trim();
      const { title, tags } = extractTitleAndTags(contentAfterPrefix);
      const subKey = normalizeKey(title);

      const topicEntry = sectionMap
        .get(currentSectionKey)!
        .topicMap.get(currentTopicKey)!;

      if (!topicEntry.subtopicMap.has(subKey)) {
        topicEntry.subtopicMap.set(subKey, {
          name: title,
          tags: new Set(tags),
        });
      } else {
        const existingSub = topicEntry.subtopicMap.get(subKey)!;
        tags.forEach((t) => existingSub.tags.add(t));
      }
    }
  }

  return Array.from(sectionMap.values()).map((sec) => ({
    name: sec.name,
    topics: Array.from(sec.topicMap.values()).map((top) => ({
      name: top.name,
      tags: Array.from(top.tags),
      subtopics: Array.from(top.subtopicMap.values()).map((sub) => ({
        name: sub.name,
        tags: Array.from(sub.tags),
      })),
    })),
  }));
}