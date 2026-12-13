import { AdminAccounts } from '../screens/admin/AdminAccounts';
import { AdminHome } from '../screens/admin/AdminHome';
import { AdminMore } from '../screens/admin/AdminMore';
import { AdminSetup } from '../screens/admin/AdminSetup';
import { AdminStudents } from '../screens/admin/AdminStudents';
import { CoordHome } from '../screens/coordinator/CoordHome';
import { CoordManage } from '../screens/coordinator/CoordManage';
import { CoordMore } from '../screens/coordinator/CoordMore';
import { CoordReviews } from '../screens/coordinator/CoordReviews';
import { CoordStudents } from '../screens/coordinator/CoordStudents';
import { StudentAttendance } from '../screens/student/StudentAttendance';
import { StudentHome } from '../screens/student/StudentHome';
import { StudentJournal } from '../screens/student/StudentJournal';
import { StudentMore } from '../screens/student/StudentMore';
import { StudentTasks } from '../screens/student/StudentTasks';
import { SupAttendance } from '../screens/supervisor/SupAttendance';
import { SupCerts } from '../screens/supervisor/SupCerts';
import { SupHome } from '../screens/supervisor/SupHome';
import { SupMore } from '../screens/supervisor/SupMore';
import { SupTrainees } from '../screens/supervisor/SupTrainees';

export const TABS = {
  student: [
    { k: 'home', i: 'home', l: 'Home', C: StudentHome }, { k: 'tasks', i: 'check-square', l: 'Requirements', C: StudentTasks },
    { k: 'journal', i: 'book-open', l: 'Journal', C: StudentJournal }, { k: 'attendance', i: 'clock', l: 'Attendance', C: StudentAttendance }, { k: 'more', i: 'grid', l: 'More', C: StudentMore },
  ],
  coordinator: [
    { k: 'home', i: 'home', l: 'Home', C: CoordHome }, { k: 'students', i: 'users', l: 'Students', C: CoordStudents },
    { k: 'reviews', i: 'inbox', l: 'Reviews', C: CoordReviews }, { k: 'manage', i: 'layers', l: 'Templates', C: CoordManage }, { k: 'more', i: 'grid', l: 'More', C: CoordMore },
  ],
  supervisor: [
    { k: 'home', i: 'home', l: 'Home', C: SupHome }, { k: 'trainees', i: 'users', l: 'Trainees', C: SupTrainees },
    { k: 'attendance', i: 'clock', l: 'Attendance', C: SupAttendance }, { k: 'certs', i: 'award', l: 'Certificates', C: SupCerts }, { k: 'more', i: 'grid', l: 'More', C: SupMore },
  ],
  admin: [
    { k: 'home', i: 'home', l: 'Home', C: AdminHome }, { k: 'students', i: 'users', l: 'Students', C: AdminStudents },
    { k: 'setup', i: 'sliders', l: 'Setup', C: AdminSetup }, { k: 'accounts', i: 'shield', l: 'Accounts', C: AdminAccounts }, { k: 'more', i: 'grid', l: 'More', C: AdminMore },
  ],
};
