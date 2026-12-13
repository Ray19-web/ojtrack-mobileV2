import React from 'react';
import { Btn, Notice, Screen } from '../../components/index';
import { useApp } from '../../context/AppContext';

// Kept only for legacy navigation links. The former screen wrote demo data to
// local storage; all real student management now lives in AdminStudents.
export function AdminStudentEdit() {
  const { nav } = useApp();
  return <Screen title="Student management" back>
    <Notice tone="warn" icon="shield">Student records are managed from the official Students list. This legacy route no longer creates or changes local demo records.</Notice>
    <Btn label="Open official students" onPress={() => nav.go('students')} />
  </Screen>;
}
