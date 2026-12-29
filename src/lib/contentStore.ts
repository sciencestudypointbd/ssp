import {
  INITIAL_NOTICES,
  INITIAL_NOTES_AND_SUGGESTIONS,
  INITIAL_PRESENTATIONS,
  NoteOrSuggestionItem,
  NoticeItem,
  PresentationItem,
} from '../data/siteData';

/**
 * Unified content store structure for future Admin Panel integration.
 * Public notices, presentations, and notes/suggestions can be pushed
 * directly from an Admin Panel backend (e.g. Firebase or Apps Script)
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

export function getLatestNotices(notices: NoticeItem[], limit = 6): NoticeItem[] {
  return notices.filter((item) => item.published !== false).slice(0, limit);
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
