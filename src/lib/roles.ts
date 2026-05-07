export type AppRole =
  | 'admin'
  | 'staff'
  | 'facility_admin'
  | 'receptionist'
  | 'nurse'
  | 'doctor'
  | 'pharmacist'
  | 'lab_tech'
  | 'radiology_tech'
  | 'viewer';

export type QueueStage =
  | 'reception'
  | 'nurse'
  | 'doctor'
  | 'pharmacy'
  | 'lab'
  | 'radiology'
  | 'completed';

export const ROLE_LABEL: Record<AppRole, { ar: string; en: string }> = {
  admin: { ar: 'مدير عام', en: 'Super Admin' },
  staff: { ar: 'موظف', en: 'Staff' },
  facility_admin: { ar: 'مدير المنشأة', en: 'Facility Admin' },
  receptionist: { ar: 'موظف استقبال', en: 'Receptionist' },
  nurse: { ar: 'ممرض', en: 'Nurse' },
  doctor: { ar: 'طبيب', en: 'Doctor' },
  pharmacist: { ar: 'صيدلي', en: 'Pharmacist' },
  lab_tech: { ar: 'فني مختبر', en: 'Lab Technician' },
  radiology_tech: { ar: 'فني أشعة', en: 'Radiology Technician' },
  viewer: { ar: 'مراقب (اطلاع فقط)', en: 'Viewer (Read-only)' },
};

export const STAGE_LABEL: Record<QueueStage, { ar: string; en: string }> = {
  reception: { ar: 'الاستقبال', en: 'Reception' },
  nurse: { ar: 'التمريض', en: 'Nursing' },
  doctor: { ar: 'الطبيب', en: 'Doctor' },
  pharmacy: { ar: 'الصيدلية', en: 'Pharmacy' },
  lab: { ar: 'المختبر', en: 'Laboratory' },
  radiology: { ar: 'الأشعة', en: 'Radiology' },
  completed: { ar: 'مكتمل', en: 'Completed' },
};

// Which stage each role is responsible for in the queue
export const ROLE_STAGE: Partial<Record<AppRole, QueueStage>> = {
  receptionist: 'reception',
  nurse: 'nurse',
  doctor: 'doctor',
  pharmacist: 'pharmacy',
  lab_tech: 'lab',
  radiology_tech: 'radiology',
};

// Linear flow — next stage after the current one is completed
export const NEXT_STAGE: Record<QueueStage, QueueStage> = {
  reception: 'nurse',
  nurse: 'doctor',
  doctor: 'pharmacy',
  pharmacy: 'completed',
  lab: 'doctor',
  radiology: 'doctor',
  completed: 'completed',
};

export const isClinicalRole = (r: AppRole | null) =>
  r === 'doctor' || r === 'nurse' || r === 'pharmacist' || r === 'lab_tech' || r === 'radiology_tech';

const admins: AppRole[] = ['admin', 'facility_admin'];

export const ROLE_ACTIONS = {
  registerPatient: [...admins, 'receptionist'],
  addVisit: [...admins, 'receptionist'],
  closeVisit: [...admins, 'doctor', 'pharmacist'],
  addVitals: [...admins, 'nurse', 'doctor'],
  addDiagnosis: [...admins, 'doctor'],
  addPrescription: [...admins, 'doctor'],
  addLabRequest: [...admins, 'doctor'],
  updateLabRequest: [...admins, 'lab_tech'],
  addRadiologyRequest: [...admins, 'doctor'],
  updateRadiologyRequest: [...admins, 'radiology_tech'],
  addReferral: [...admins, 'doctor'],
  completeCase: [...admins, 'doctor', 'pharmacist'],
} satisfies Record<string, AppRole[]>;

export type RoleAction = keyof typeof ROLE_ACTIONS;

export const canPerform = (role: AppRole | null, action: RoleAction) =>
  Boolean(role && ROLE_ACTIONS[action].includes(role));
