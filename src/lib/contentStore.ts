import {
  CourseItem,
  INITIAL_NOTICES,
  INITIAL_NOTES_AND_SUGGESTIONS,
  INITIAL_PRESENTATIONS,
  NoteOrSuggestionItem,
  NoticeItem,
  PresentationItem,
  ProgramGroup,
  PROGRAMS,
} from '../data/siteData';

/**
 * Unified content store structure for future Admin Panel integration.
 * Public notices, presentations, and notes/suggestions can be pushed
 * directly from an Admin Panel backend (Firebase Firestore)
 * through these clean interfaces without changing page components.
 *
 * NOTE: Student Registration data is NEVER stored in this module or localStorage.
 */

export const CONTENT_ENDPOINTS = {
  notices: '', // Future Admin Panel / CMS API endpoint for Notice Board
  presentations: '', // Future Admin Panel / HTML Presentation upload endpoint
  notes: '', // Future Admin Panel endpoint for Notes & Suggestions
};

export interface ContentStoreSnapshot {
  notices: NoticeItem[];
  presentations: PresentationItem[];
  notesAndSuggestions: NoteOrSuggestionItem[];
}

export function getInitialContentSnapshot(): ContentStoreSnapshot {
  return {
    notices: INITIAL_NOTICES.filter((item) => item.published !== false),
    presentations: INITIAL_PRESENTATIONS,
    notesAndSuggestions: INITIAL_NOTES_AND_SUGGESTIONS,
  };
}

export function sortNoticesPinnedFirst(notices: NoticeItem[]): NoticeItem[] {
  return [...notices].sort((a, b) => {
    const aPin = a.pinned ? 1 : 0;
    const bPin = b.pinned ? 1 : 0;
    if (aPin !== bPin) return bPin - aPin;
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });
}

export function getLatestNotices(notices: NoticeItem[], limit = 6): NoticeItem[] {
  return sortNoticesPinnedFirst(
    notices.filter((item) => item.published !== false)
  ).slice(0, limit);
}

export function mergeNotesWithDefaults(
  remoteNotes: NoteOrSuggestionItem[],
  defaultNotes: NoteOrSuggestionItem[],
  hiddenNoteIds: string[] = []
): NoteOrSuggestionItem[] {
  const hiddenSet = new Set(hiddenNoteIds);
  const remoteIds = new Set(remoteNotes.map((n) => n.id));
  const customOrOverridden = remoteNotes.filter((n) => !hiddenSet.has(n.id));
  const visibleDefaults = defaultNotes.filter(
    (d) => !hiddenSet.has(d.id) && !remoteIds.has(d.id)
  );
  return [...customOrOverridden, ...visibleDefaults];
}

export function getProgramIdForAcademicClass(
  cls: string
): 'below_ssc' | 'ssc' | 'hsc' | 'undergraduate' {
  const clean = cls.trim().toLowerCase();
  if (clean === 'class 6' || clean === 'class 7' || clean === 'class 8' || clean === 'below_ssc' || clean === 'below ssc') {
    return 'below_ssc';
  }
  if (clean === 'hsc' || clean === 'hsc program') return 'hsc';
  if (clean === 'undergraduate' || clean === 'ug') return 'undergraduate';
  return 'ssc';
}

export function getAcademicClassForCourse(course: Pick<CourseItem, 'academicClass' | 'programId' | 'programTitle'>): 'Class 6' | 'Class 7' | 'Class 8' | 'SSC' | 'HSC' | 'Undergraduate' {
  const explicit = (course.academicClass || '').trim();
  if (
    explicit === 'Class 6' ||
    explicit === 'Class 7' ||
    explicit === 'Class 8' ||
    explicit === 'SSC' ||
    explicit === 'HSC' ||
    explicit === 'Undergraduate'
  ) {
    return explicit;
  }
  const titleClean = (course.programTitle || '').trim();
  if (titleClean === 'Class 6' || titleClean === 'Class 7' || titleClean === 'Class 8') {
    return titleClean;
  }
  if (course.programId === 'hsc') return 'HSC';
  if (course.programId === 'undergraduate') return 'Undergraduate';
  if (course.programId === 'below_ssc') return 'Class 6';
  return 'SSC';
}

export function mergeCoursesWithDefaults(
  remoteCourses: CourseItem[],
  hiddenCourseIds: string[] = [],
  basePrograms: ProgramGroup[] = PROGRAMS
): ProgramGroup[] {
  const hiddenSet = new Set(hiddenCourseIds);
  const remoteById = new Map(remoteCourses.map((c) => [c.id, c]));

  const hasBelowSsc = remoteCourses.some(
    (rc) => !hiddenSet.has(rc.id) && rc.programId === 'below_ssc'
  );
  const programsToMerge: ProgramGroup[] =
    hasBelowSsc && !basePrograms.some((p) => p.id === 'below_ssc')
      ? [
          {
            id: 'below_ssc',
            title: 'Below SSC (Class 6–8)',
            bnTitle: 'ষষ্ঠ–অষ্টম শ্রেণি (Class 6–8)',
            levelLabel: 'Class 6, 7 & 8',
            description:
              'Foundational mathematics, English, and science courses tailored for Class 6, 7, and 8 students.',
            courses: [],
          },
          ...basePrograms,
        ]
      : basePrograms;

  return programsToMerge.map((program) => {
    const defaultIds = new Set(program.courses.map((c) => c.id));
    const visibleDefaults = program.courses
      .filter((c) => !hiddenSet.has(c.id))
      .map((c) => {
        const override = remoteById.get(c.id);
        return override ? { ...c, ...override, id: c.id } : c;
      });

    // Also include overridden defaults that were moved into this programId
    const movedInDefaults = remoteCourses.filter(
      (rc) =>
        !hiddenSet.has(rc.id) &&
        rc.programId === program.id &&
        !defaultIds.has(rc.id)
    );

    // Keep only courses whose effective programId matches this program
    const keptDefaults = visibleDefaults.filter((c) => c.programId === program.id);

    const combined = [...keptDefaults, ...movedInDefaults].sort((a, b) => {
      const aPin = a.pinned ? 1 : 0;
      const bPin = b.pinned ? 1 : 0;
      return bPin - aPin;
    });

    return {
      ...program,
      courses: combined,
    };
  });
}

export function createNoticeRecord(
  input: Omit<NoticeItem, 'id' | 'date' | 'published'>
): NoticeItem {
  return {
    ...input,
    id: `notice-${Date.now()}`,
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    published: true,
  };
}

export function createUploadedPresentation(params: {
  title: string;
  bnTitle?: string;
  topic: PresentationItem['topic'];
  level: string;
  summary: string;
  htmlContent: string;
}): PresentationItem {
  const topicLabels: Record<PresentationItem['topic'], string> = {
    Light: 'আলো',
    Magnetism: 'চুম্বক',
    Quantum: 'কোয়ান্টাম',
    Custom: 'বিজ্ঞান',
  };

  return {
    id: `pres-upload-${Date.now()}`,
    title: params.title.trim(),
    bnTitle: (params.bnTitle || params.title).trim(),
    topic: params.topic,
    topicBn: topicLabels[params.topic],
    level: params.level.trim() || 'All Levels',
    summary:
      params.summary.trim() ||
      'Uploaded standalone HTML science presentation ready for preview.',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    source: 'html-upload',
    htmlContent: params.htmlContent,
  };
}
