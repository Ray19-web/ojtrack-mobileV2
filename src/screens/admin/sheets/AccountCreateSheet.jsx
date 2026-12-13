import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Btn, Chips, Field, Notice, Seg, Sheet } from '../../../components/index';
import { s } from '../../../theme/index';
const { COORDINATOR_ID_RE, normalizePersonName, resolveCoordinatorProgramCode } = require('../../../lib/adminSetupValidation');
const { formatProgramChoiceLabel, validateStudentCreateInput } = require('../../../lib/adminStudentValidation');

export function AccountCreateSheet({ options, programs = [], existingCoordinators = [], fixedRole = null, onClose, onCreate }) {
  const [role, setRole] = useState(fixedRole || 'student');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pendingRequest = useRef({ payloadKey: '', requestId: '' });
  const [v, setV] = useState({
    first: '', middle: '', last: '', email: '', studentId: '', year: '4th Year', hours: '486',
    programId: options.programs?.[0]?.id || '', termId: options.terms?.[0]?.id || '', coordinatorId: '',
    coordinatorIdNo: '', company: '', location: '', supervisorFirst: '', supervisorMiddle: '', supervisorLast: '',
    phone: '',
  });
  const [issues, setIssues] = useState({});
  const set = (key) => (value) => { setV((old) => ({ ...old, [key]: value })); setError(''); setIssues((old) => ({ ...old, [key]: '' })); };
  const name = normalizePersonName({ firstName: v.first, middleName: v.middle, lastName: v.last });
  const submit = async () => {
    const nextIssues = {};
    if (role !== 'student' && role !== 'company') {
      if (!v.first.trim()) nextIssues.first = 'First name is required.';
      if (!v.last.trim()) nextIssues.last = 'Last name is required.';
    }
    if (role !== 'student' && !/^\S+@\S+\.\S+$/.test(v.email.trim())) {
      nextIssues.email = 'Enter a valid account email.';
    }
    let studentData = null;
    if (role === 'student') {
      const studentCheck = validateStudentCreateInput({ ...v, programs });
      if (!studentCheck.valid) {
        if (!v.first.trim()) nextIssues.first = 'First name is required.';
        if (!v.last.trim()) nextIssues.last = 'Last name is required.';
        if (!v.studentId.trim()) nextIssues.studentId = 'Student ID is required.';
        setIssues(nextIssues);
        setError(studentCheck.error);
        return;
      }
      studentData = studentCheck.value;
    }
    const cleanCoordId = v.coordinatorIdNo.trim();
    if (role === 'coordinator') {
      if (!COORDINATOR_ID_RE.test(cleanCoordId)) nextIssues.coordinatorIdNo = 'Enter a valid coordinator ID.';
      if (!v.programId) nextIssues.programId = 'Select an active academic program.';
      if (existingCoordinators.some((coord) => coord.coordinator_id_no?.trim().toLowerCase() === cleanCoordId.toLowerCase())) {
        nextIssues.coordinatorIdNo = 'That coordinator ID is already assigned.';
      }
    }
    if (role === 'company' && v.company.trim().length < 2) {
      nextIssues.company = 'Enter a company name (at least 2 characters).';
    }
    if (Object.keys(nextIssues).length) {
      setIssues(nextIssues);
      setError(Object.values(nextIssues)[0]);
      return;
    }
    const hasSupParts = Boolean(v.supervisorFirst.trim() || v.supervisorMiddle.trim() || v.supervisorLast.trim());
    if (role === 'company') {
      if (v.company.trim().length < 2) { setError('Enter a company name (at least 2 characters).'); return; }
      if (hasSupParts && (!v.supervisorFirst.trim() || !v.supervisorLast.trim())) {
        setError('Enter both first and last name for the supervisor, or leave all supervisor fields blank.');
        return;
      }
    }
    const department = resolveCoordinatorProgramCode(v.programId, programs, options.programs);
    if (role === 'coordinator' && !department) {
      setError('Could not determine the selected program code.');
      return;
    }
    const supervisorFullName = normalizePersonName({
      firstName: v.supervisorFirst,
      middleName: v.supervisorMiddle,
      lastName: v.supervisorLast,
    });
    const profile = role === 'student'
      ? { student_id_no: studentData.studentIdNo, program_id: studentData.programId, academic_term_id: studentData.termId, coordinator_id: studentData.coordinatorId, required_hours: studentData.requiredHours, contact_number: studentData.contactNumber, first_name: studentData.firstName, middle_name: studentData.middleName, last_name: studentData.lastName, name_extensions: [], year_level: studentData.yearLevel }
      : role === 'coordinator'
        ? { department, coordinator_id_no: cleanCoordId, contact_number: v.phone.trim(), first_name: v.first.trim(), middle_name: v.middle.trim(), last_name: v.last.trim(), name_extensions: [] }
        : role === 'company'
          ? { company_name: v.company.trim(), supervisor_name: supervisorFullName, supervisor_first_name: v.supervisorFirst.trim(), supervisor_middle_name: v.supervisorMiddle.trim(), supervisor_last_name: v.supervisorLast.trim(), supervisor_name_extensions: [], location: v.location.trim(), contact_number: v.phone.trim() }
          : { name_extensions: [] };
    const account = { name: role === 'company' ? v.company.trim() : role === 'student' ? studentData.displayName : name, email: role === 'student' ? studentData.email : v.email.trim(), role, profile };
    const payloadKey = JSON.stringify(account);
    if (pendingRequest.current.payloadKey !== payloadKey || !pendingRequest.current.requestId) {
      pendingRequest.current = { payloadKey, requestId: randomUUID() };
    }
    setBusy(true); setError('');
    try {
      await onCreate(account, '', pendingRequest.current.requestId);
      pendingRequest.current = { payloadKey: '', requestId: '' };
      onClose();
    } catch (cause) {
      setError(cause.message || 'Could not create account.');
    } finally {
      setBusy(false);
    }
  };
  const sheetTitle = fixedRole === 'coordinator' ? 'New coordinator' : fixedRole === 'company' ? 'New company' : fixedRole === 'student' ? 'New student' : 'Create account';
  const submitLabel = busy
    ? 'Creating…'
    : fixedRole === 'coordinator'
      ? 'Create coordinator'
      : fixedRole === 'company'
        ? 'Create company'
        : fixedRole === 'student'
          ? 'Create student'
          : 'Create account';
  const programOptions = (options.programs || []).map((item) => {
    const matched = programs.find((program) => Number(program.id) === Number(item.id));
    return {
      k: String(item.id),
      l: formatProgramChoiceLabel({ code: matched?.code || item.code, name: item.name || matched?.name }),
    };
  });
  const termOptions = (options.terms || []).map((item) => ({ k: String(item.id), l: item.name }));
  return (
    <Sheet title={sheetTitle} onClose={() => !busy && onClose()} footer={<Btn label={submitLabel} disabled={busy} onPress={submit} />}>
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {!fixedRole ? <Seg value={role} onChange={(next) => { setRole(next); setError(''); }} options={[{ k: 'student', l: 'Student' }, { k: 'coordinator', l: 'Coordinator' }, { k: 'company', l: 'Company' }, { k: 'admin', l: 'Admin' }]} /> : null}
      {role === 'company' ? (
        <>
          <Field label="Company / organization name" required value={v.company} onChangeText={set('company')} error={issues.company} maxLength={100} />
          <Field label="Workplace location" value={v.location} onChangeText={set('location')} maxLength={200} />
          <Text style={s.label}>SUPERVISOR NAME (OPTIONAL)</Text>
          <Field label="Supervisor first name" value={v.supervisorFirst} onChangeText={set('supervisorFirst')} maxLength={60} autoCapitalize="characters" />
          <Field label="Supervisor middle name" value={v.supervisorMiddle} onChangeText={set('supervisorMiddle')} maxLength={60} autoCapitalize="characters" />
          <Field label="Supervisor last name" value={v.supervisorLast} onChangeText={set('supervisorLast')} maxLength={60} autoCapitalize="characters" />
        </>
      ) : (
        <>
          <Field label="First name" required value={v.first} onChangeText={set('first')} error={issues.first} maxLength={60} />
          <Field label="Middle name" value={v.middle} onChangeText={set('middle')} maxLength={60} />
          <Field label="Last name" required value={v.last} onChangeText={set('last')} error={issues.last} maxLength={60} />
        </>
      )}
      {role === 'student' ? (
        <>
          <Field label="Student ID" required value={v.studentId} onChangeText={set('studentId')} error={issues.studentId} autoCapitalize="characters" maxLength={30} />
          <Field label="Email (optional)" value={v.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" maxLength={150} />
          <Text style={s.label}>ASSIGNED PROGRAM</Text>
          {programOptions.length ? <Chips stack value={String(v.programId)} onChange={(value) => set('programId')(Number(value))} options={programOptions} /> : <Notice tone="warn" icon="alert-circle">No active programs available.</Notice>}
          <View style={{ height: 12 }} />
          <Text style={s.label}>ACTIVE TERM</Text>
          {termOptions.length ? <Chips value={String(v.termId)} onChange={(value) => set('termId')(Number(value))} options={termOptions} /> : <Notice tone="warn" icon="alert-circle">No active term available.</Notice>}
          <View style={{ height: 12 }} />
          <Text style={s.label}>YEAR LEVEL</Text>
          <Chips wrap value={v.year} onChange={set('year')} options={[
            { k: '1st Year', l: '1st Year' },
            { k: '2nd Year', l: '2nd Year' },
            { k: '3rd Year', l: '3rd Year' },
            { k: '4th Year', l: '4th Year' },
            { k: '5th Year', l: '5th Year' },
          ]} />
          <View style={{ height: 12 }} />
          <Field label="Required hours" value={v.hours} onChangeText={set('hours')} keyboardType="numeric" maxLength={4} />
        </>
      ) : <Field label="Account email" required value={v.email} onChangeText={set('email')} error={issues.email} autoCapitalize="none" keyboardType="email-address" maxLength={150} />}
      {role === 'coordinator' ? (
        <>
          <Field label="Coordinator ID" required value={v.coordinatorIdNo} onChangeText={set('coordinatorIdNo')} error={issues.coordinatorIdNo} autoCapitalize="characters" maxLength={30} />
          <Text style={s.label}>ASSIGNED PROGRAM</Text>
          {programOptions.length ? <Chips stack value={String(v.programId)} onChange={(value) => set('programId')(Number(value))} options={programOptions} /> : <Notice tone="warn" icon="alert-circle">Create and activate an academic program first before adding a coordinator.</Notice>}
          <View style={{ height: 12 }} />
        </>
      ) : null}
      <Field label="Contact number (optional)" value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={30} />
      <Notice icon="shield">Creation is verified by your active administrator session.</Notice>
      <View style={{ height: 8 }} />
    </Sheet>
  );
}
