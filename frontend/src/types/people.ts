
export type StudentStatus = "ACTIVE" | "INACTIVE" | "TRANSFERRED_OUT" | "GRADUATED";

export interface Guardian {
  id: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  occupation: string | null;
  address: string | null;
}

export interface StudentGuardianLink {
  id: string;
  relation: string;
  isPrimary: boolean;
  guardianId: string;
  guardian: Guardian;
}

export interface StudentHistoryItem {
  id: string;
  type: string;
  fromLabel: string | null;
  toLabel: string | null;
  note: string | null;
  academicYearName: string | null;
  createdAt: string;
}

export interface Student {
  id: string;
  studentId: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  photoUrl: string | null;
  admissionDate: string;
  status: StudentStatus;
  rollNumber: number | null;
  academicYear?: { id: string; name: string } | null;
  schoolClass?: { id: string; name: string } | null;
  section?: { id: string; name: string } | null;
  department?: { id: string; name: string } | null;
  // list view: primary guardian only
  guardians?: { relation: string; guardian: { firstName: string; lastName: string; phone: string } }[];
}

export interface StudentDetail extends Omit<Student, "guardians"> {
  user: { id: string; email: string; isActive: boolean } | null;
  guardians: StudentGuardianLink[];
  history: StudentHistoryItem[];
}

interface Employee {
  id: string;
  employeeId: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string | null;
  email: string | null;
  phone: string;
  address: string | null;
  joiningDate: string;
  departmentId: string | null;
  department?: { id: string; name: string } | null;
  basicSalary: number | null;
  photoUrl: string | null;
  isActive: boolean;
}

export interface Teacher extends Employee {
  qualification: string | null;
  specialization: string | null;
  _count?: { assignments: number };
}

export interface SectionRef {
  id: string;
  name: string;
  schoolClass: { id: string; name: string };
}

export interface TeacherDetail extends Teacher {
  assignments: {
    id: string;
    sectionId: string;
    subjectId: string;
    section: SectionRef;
    subject: { id: string; name: string; code: string };
  }[];
  classSections: SectionRef[];
}

export interface Staff extends Employee {
  designation: string;
}

