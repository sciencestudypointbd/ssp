import { AdmissionRecord, SavedRegistration } from '../data/siteData';

export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwuh3w_rq3lRbnVKOvxV4CtMXzB0v2RThUOvgbhwLBRDBLY0LEPtgwK_3ZD5_FCah16/exec';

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
