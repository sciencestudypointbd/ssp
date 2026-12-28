import { AdmissionRecord, SavedRegistration } from '../data/siteData';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
export const SPREADSHEET_ID_KEY = 'ssp_google_sheet_id_v1';
export const REGISTRATION_TAB = 'Registration';
export const ADMISSION_TAB = 'Admission';

const REGISTRATION_HEADERS = [
  'Submitted At',
  'Reg No',
  'Student Name',
  'Phone / WhatsApp',
  'Institution',
  'Program',
  'Subjects',
  'Note',
];

const ADMISSION_HEADERS = [
  'Admitted At',
  'Admission Roll',
  'Reg No',
  'Student Name',
  'Phone / WhatsApp',
  'Program',
  'Subjects',
  'Email',
  'Date of Birth',
  'Address',
];

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  url: string;
  tabNames: string[];
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getSavedSpreadsheetId(): string | null {
  try {
    return localStorage.getItem(SPREADSHEET_ID_KEY);
  } catch {
    return null;
  }
}

export function saveSpreadsheetId(id: string | null) {
  try {
    if (id) {
      localStorage.setItem(SPREADSHEET_ID_KEY, id);
    } else {
      localStorage.removeItem(SPREADSHEET_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

async function sheetsFetch(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Google Sheets request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // keep fallback message
    }
    throw new SheetsApiError(message, res.status);
  }
  return res.json();
}

export async function getSpreadsheetMetadata(
  token: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  const data = await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    token
  );
  const tabNames: string[] = (data.sheets ?? []).map(
    (s: { properties?: { title?: string } }) => s.properties?.title ?? ''
  );
  return {
    spreadsheetId,
    title: data.properties?.title ?? 'Google Sheet',
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
    tabNames,
  };
}

export async function ensureTabsAndHeaders(
  token: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  const meta = await getSpreadsheetMetadata(token, spreadsheetId);
  const missingTabs: string[] = [];

  if (!meta.tabNames.includes(REGISTRATION_TAB)) {
    missingTabs.push(REGISTRATION_TAB);
  }
  if (!meta.tabNames.includes(ADMISSION_TAB)) {
    missingTabs.push(ADMISSION_TAB);
  }

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: { title },
            },
          })),
        }),
      }
    );
  }

  // Ensure header rows exist for both tabs without overwriting existing data
  const checkAndWriteHeader = async (tab: string, headers: string[]) => {
    const existing = await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${tab}!A1:Z1`)}`,
      token
    );
    const hasHeader = Array.isArray(existing.values) && existing.values.length > 0 && existing.values[0].length > 0;
    if (!hasHeader) {
      await sheetsFetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${tab}!A1`)}?valueInputOption=USER_ENTERED`,
        token,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [headers] }),
        }
      );
    }
  };

  await checkAndWriteHeader(REGISTRATION_TAB, REGISTRATION_HEADERS);
  await checkAndWriteHeader(ADMISSION_TAB, ADMISSION_HEADERS);

  return getSpreadsheetMetadata(token, spreadsheetId);
}

export async function createScienceStudySpreadsheet(
  token: string
): Promise<SheetMetadata> {
  const created = await sheetsFetch(SHEETS_BASE, token, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title: 'Science Study Point.bd — Registration & Admission',
      },
      sheets: [
        { properties: { title: REGISTRATION_TAB } },
        { properties: { title: ADMISSION_TAB } },
      ],
    }),
  });

  const spreadsheetId: string = created.spreadsheetId;
  await ensureTabsAndHeaders(token, spreadsheetId);
  saveSpreadsheetId(spreadsheetId);

  return getSpreadsheetMetadata(token, spreadsheetId);
}

export async function appendRegistrationRow(
  token: string,
  spreadsheetId: string,
  rec: SavedRegistration
): Promise<void> {
  await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${REGISTRATION_TAB}!A:H`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            rec.submittedAt,
            rec.refId,
            rec.studentName,
            rec.phone,
            rec.institution,
            rec.programTitle,
            rec.subjects.join(', '),
            rec.goal,
          ],
        ],
      }),
    }
  );
}

export async function appendAdmissionRow(
  token: string,
  spreadsheetId: string,
  rec: AdmissionRecord
): Promise<void> {
  await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ADMISSION_TAB}!A:J`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            rec.admittedAt,
            rec.rollNo,
            rec.regNo,
            rec.studentName,
            rec.phone,
            rec.programTitle,
            rec.subjects.join(', '),
            rec.email,
            rec.dateOfBirth,
            rec.address,
          ],
        ],
      }),
    }
  );
}

export async function fetchSheetRegistrations(
  token: string,
  spreadsheetId: string
): Promise<SavedRegistration[]> {
  const data = await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${REGISTRATION_TAB}!A2:H`)}`,
    token
  );
  const rows: string[][] = data.values ?? [];
  return rows
    .filter((row) => row[1]?.trim())
    .map((row) => {
      const programTitle = row[5] ?? 'HSC Program';
      const programId = programTitle.toLowerCase().includes('ssc')
        ? 'ssc'
        : programTitle.toLowerCase().includes('under')
        ? 'undergraduate'
        : 'hsc';
      return {
        submittedAt: row[0] ?? '',
        refId: (row[1] ?? '').trim().toUpperCase(),
        studentName: row[2] ?? '',
        phone: row[3] ?? '',
        institution: row[4] ?? '',
        programId,
        programTitle,
        subjects: row[6]
          ? row[6]
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        goal: row[7] ?? '',
      };
    });
}

export async function fetchSheetAdmissions(
  token: string,
  spreadsheetId: string
): Promise<AdmissionRecord[]> {
  const data = await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ADMISSION_TAB}!A2:J`)}`,
    token
  );
  const rows: string[][] = data.values ?? [];
  return rows
    .filter((row) => row[1]?.trim())
    .map((row) => {
      const programTitle = row[5] ?? 'HSC Program';
      const programId = programTitle.toLowerCase().includes('ssc')
        ? 'ssc'
        : programTitle.toLowerCase().includes('under')
        ? 'undergraduate'
        : 'hsc';
      return {
        admittedAt: row[0] ?? '',
        rollNo: (row[1] ?? '').trim().toUpperCase(),
        regNo: (row[2] ?? '').trim().toUpperCase(),
        studentName: row[3] ?? '',
        phone: row[4] ?? '',
        programId,
        programTitle,
        subjects: row[6]
          ? row[6]
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        email: row[7] ?? '',
        dateOfBirth: row[8] ?? '',
        address: row[9] ?? '',
      };
    });
}

export async function syncLocalRecordsToSheets(
  token: string,
  spreadsheetId: string,
  localRegs: SavedRegistration[],
  localAdmissions: AdmissionRecord[]
): Promise<{ regsAdded: number; admissionsAdded: number }> {
  const [remoteRegs, remoteAdmissions] = await Promise.all([
    fetchSheetRegistrations(token, spreadsheetId),
    fetchSheetAdmissions(token, spreadsheetId),
  ]);

  const existingRegIds = new Set(remoteRegs.map((r) => r.refId.toUpperCase()));
  const existingRollIds = new Set(remoteAdmissions.map((a) => a.rollNo.toUpperCase()));

  let regsAdded = 0;
  for (const reg of localRegs) {
    if (!existingRegIds.has(reg.refId.toUpperCase())) {
      await appendRegistrationRow(token, spreadsheetId, reg);
      existingRegIds.add(reg.refId.toUpperCase());
      regsAdded += 1;
    }
  }

  let admissionsAdded = 0;
  for (const adm of localAdmissions) {
    if (!existingRollIds.has(adm.rollNo.toUpperCase())) {
      await appendAdmissionRow(token, spreadsheetId, adm);
      existingRollIds.add(adm.rollNo.toUpperCase());
      admissionsAdded += 1;
    }
  }

  return { regsAdded, admissionsAdded };
}
