import { AdmissionRecord, ProgramId, SavedRegistration } from '../data/siteData';

export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwuh3w_rq3lRbnVKOvxV4CtMXzB0v2RThUOvgbhwLBRDBLY0LEPtgwK_3ZD5_FCah16/exec';

export interface VerifyRegistrationResult {
  found: boolean;
  registration?: SavedRegistration;
  alreadyAdmitted?: boolean;
  existingRollNo?: string;
  error?: string;
}

function mapProgramId(programTitle: string): ProgramId {
  const lower = (programTitle || '').toLowerCase();
  if (lower.includes('ssc')) return 'ssc';
  if (lower.includes('under') || lower.includes('hon') || lower.includes('ug')) {
    return 'undergraduate';
  }
  return 'hsc';
}

function parseSubjects(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Verifies a Registration Number directly from Google Apps Script.
 * Does NOT rely on localStorage or device-cached registrations.
 */
export async function verifyRegistrationFromSheet(
  regNo: string
): Promise<VerifyRegistrationResult> {
  const cleaned = regNo.trim().toUpperCase();
  if (!cleaned) {
    return {
      found: false,
      error: 'অনুগ্রহ করে আপনার রেজিস্ট্রেশন নম্বর (যেমন: SSP-123456) লিখুন।',
    };
  }

  try {
    const url = `${APPS_SCRIPT_URL}?action=verify&regNo=${encodeURIComponent(
      cleaned
    )}`;
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        found: false,
        error:
          'Google Apps Script থেকে রেজিস্ট্রেশন যাচাই করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      };
    }

    const rawText = await response.text();
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        found: false,
        error:
          'Google Apps Script থেকে সঠিক যাচাই তথ্য (JSON) পাওয়া যায়নি। Web App-এ doGet(e) যাচাই ফাংশনটি চালু আছে কিনা নিশ্চিত করুন।',
      };
    }

    const candidate = (payload.data ||
      payload.registration ||
      payload.record ||
      payload) as Record<string, unknown>;

    const matchedRegNo = String(
      candidate.regNo || candidate.refId || ''
    )
      .trim()
      .toUpperCase();

    const isExplicitlyNotFound =
      payload.found === false ||
      payload.success === false ||
      payload.exists === false;

    if (isExplicitlyNotFound || !matchedRegNo) {
      return {
        found: false,
        error:
          typeof payload.message === 'string' && payload.message.trim()
            ? payload.message
            : 'এই রেজিস্ট্রেশন নম্বরটি Google Sheets-এ পাওয়া যায়নি। আগে রেজিস্ট্রেশন সম্পন্ন করে তারপর ভর্তি ফর্ম পূরণ করুন।',
      };
    }

    const programTitle = String(
      candidate.program || candidate.programTitle || 'HSC Program'
    );

    const registration: SavedRegistration = {
      refId: matchedRegNo,
      studentName: String(
        candidate.name || candidate.studentName || 'Registered Student'
      ).trim(),
      phone: String(candidate.phone || '').trim(),
      institution: String(candidate.institution || '').trim(),
      programId: mapProgramId(programTitle),
      programTitle,
      subjects: parseSubjects(candidate.subjects),
      goal: String(candidate.note || candidate.goal || '').trim(),
      submittedAt: String(
        candidate.submittedAt ||
          candidate.timestamp ||
          new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
      ),
    };

    const existingRollNo = candidate.rollNo
      ? String(candidate.rollNo).trim()
      : undefined;

    return {
      found: true,
      registration,
      alreadyAdmitted: Boolean(payload.alreadyAdmitted || existingRollNo),
      existingRollNo,
    };
  } catch {
    return {
      found: false,
      error:
        'সার্ভার বা ইন্টারনেট সমস্যার কারণে Google Sheets থেকে রেজিস্ট্রেশন নম্বর যাচাই করা যায়নি। আবার চেষ্টা করুন।',
    };
  }
}

export async function sendRegistrationToSheet(
  record: SavedRegistration
): Promise<void> {
  const payload = {
    type: 'Registration',
    regNo: record.refId,
    name: record.studentName,
    phone: record.phone,
    institution: record.institution,
    program: record.programTitle,
    subjects: record.subjects.join(', '),
    note: record.goal,
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    body: JSON.stringify(payload),
  });
}

export async function sendAdmissionToSheet(
  record: AdmissionRecord
): Promise<void> {
  const payload = {
    type: 'Admission',
    regNo: record.regNo,
    rollNo: record.rollNo,
    name: record.studentName,
    phone: record.phone,
    email: record.email,
    dob: record.dateOfBirth,
    program: record.programTitle,
    subjects: record.subjects.join(', '),
    address: record.address,
    status: 'Confirmed',
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    body: JSON.stringify(payload),
  });
}
