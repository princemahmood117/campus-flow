export interface SchoolProfile {
  id: string;
  name: string;
  motto: string | null;
  logoUrl: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  establishedYear: number | null;
  workingDays: number[];
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  _count?: { sessions: number };
}

export interface AcademicSession {
  id: string;
  name: string;
  academicYearId: string;
  startDate: string;
  endDate: string;
  academicYear?: { id: string; name: string };
}

export interface Holiday {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  type: string;
  description: string | null;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  _count?: { subjects: number };
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  type: string;
  description: string | null;
  departmentId: string | null;
  department?: { id: string; name: string } | null;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: number;
  description: string | null;
  sections?: { id: string; name: string }[];
  _count?: { subjects: number };
}

export interface Section {
  id: string;
  name: string;
  classId: string;
  capacity: number;
  roomId: string | null;
  schoolClass?: { id: string; name: string };
  room?: { id: string; name: string } | null;
  classTeacherId?: string | null;
  classTeacher?: { id: string; firstName: string; lastName: string } | null;
}


export interface Room {
  id: string;
  name: string;
  building: string | null;
  type: string;
  capacity: number;
}

export interface Period {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  sortOrder: number;
}

export interface Grade {
  id: string;
  grade: string;
  minMarks: number;
  maxMarks: number;
  gradePoint: number;
  remark: string | null;
}

export interface ClassSubject {
  id: string;
  classId: string;
  subjectId: string;
  fullMarks: number;
  passMarks: number;
  isOptional: boolean;
  subject: { id: string; name: string; code: string; type: string };
}