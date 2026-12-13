import { ActivityLog } from '../screens/admin/ActivityLog';
import { AdminAttendance } from '../screens/admin/AdminAttendance';
import { AdminCertificates } from '../screens/admin/AdminCertificates';
import { AdminEvaluations } from '../screens/admin/AdminEvaluations';
import { AdminReports } from '../screens/admin/AdminReports';
import { AdminStudentEdit } from '../screens/admin/AdminStudentEdit';
import { CoordStudentProfile } from '../screens/coordinator/CoordStudentProfile';
import { EvalResults } from '../screens/coordinator/EvalResults';
import { ReviewDetail } from '../screens/coordinator/ReviewDetail';
import { Announcements } from '../screens/shared/Announcements';
import { Chat } from '../screens/shared/Chat';
import { Messages } from '../screens/shared/Messages';
import { Notifications } from '../screens/shared/Notifications';
import { Profile } from '../screens/shared/Profile';
import { Compilations } from '../screens/student/Compilations';
import { StudentCerts } from '../screens/student/StudentCerts';
import { StudentEvals } from '../screens/student/StudentEvals';
import { SubmissionDetail } from '../screens/student/SubmissionDetail';
import { EvalFill } from '../screens/supervisor/EvalFill';
import { SupEvals } from '../screens/supervisor/SupEvals';
import { TraineeDetail } from '../screens/supervisor/TraineeDetail';

export const STACK = {
  notifications: Notifications, profile: Profile, announcements: Announcements, messages: Messages, chat: Chat,
  detail: SubmissionDetail, evaluations: StudentEvals, compilations: Compilations, certificates: StudentCerts,
  studentProfile: CoordStudentProfile, review: ReviewDetail, evalResults: EvalResults,
  trainee: TraineeDetail, supEvals: SupEvals, evalFill: EvalFill,
  studentEdit: AdminStudentEdit, activity: ActivityLog,
  adminAttendance: AdminAttendance, adminEvaluations: AdminEvaluations,
  adminCertificates: AdminCertificates, adminReports: AdminReports,
};
