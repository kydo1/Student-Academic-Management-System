const { calculateScore } = require('../../src/services/grade.calculator');

const SLOTS = [
  { dayOfWeek: 2, startPeriod: 1, endPeriod: 3 },
  { dayOfWeek: 3, startPeriod: 1, endPeriod: 3 },
  { dayOfWeek: 4, startPeriod: 4, endPeriod: 6 },
  { dayOfWeek: 5, startPeriod: 1, endPeriod: 3 },
  { dayOfWeek: 6, startPeriod: 7, endPeriod: 9 },
  { dayOfWeek: 2, startPeriod: 7, endPeriod: 9 },
  { dayOfWeek: 3, startPeriod: 4, endPeriod: 6 },
  { dayOfWeek: 4, startPeriod: 1, endPeriod: 3 },
  { dayOfWeek: 5, startPeriod: 7, endPeriod: 9 },
  { dayOfWeek: 7, startPeriod: 1, endPeriod: 3 },
];

const ROOMS = ['A1-201', 'A1-305', 'B2-102', 'B2-410', 'C3-201', 'H1-101', 'H2-303', 'A2-204'];

const createRandom = (seed) => {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
};

const roundQuarter = (value) => Math.min(10, Math.max(0, Math.round(value * 4) / 4));

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const firstWeekday = (startDate, dayOfWeek) => {
  const target = dayOfWeek === 8 ? 0 : dayOfWeek - 1;
  const start = new Date(startDate);
  const offset = (target - start.getUTCDay() + 7) % 7;
  return addDays(start, offset);
};

const createSection = (prisma, { subject, semester, teacher, slot, index, maxStudents = 60, suffix }) =>
  prisma.courseSection.create({
    data: {
      sectionCode: `${subject.subjectCode}.${suffix || String(index + 1).padStart(2, '0')}`,
      subjectId: subject.id,
      semesterId: semester.id,
      teacherId: teacher.id,
      maxStudents,
      room: ROOMS[index % ROOMS.length],
      status: semester.status === 'CLOSED' ? 'CLOSED' : 'OPEN',
      ...slot,
    },
  });

const buildScore = (random, profile, includeFinal) => {
  const base = profile + (random() - 0.5) * 3;
  const attendanceScore = roundQuarter(base + 1.5);
  const midtermScore = roundQuarter(base);
  const finalScore = includeFinal ? roundQuarter(base + (random() - 0.5) * 2) : null;
  return { attendanceScore, midtermScore, finalScore, ...calculateScore({ attendanceScore, midtermScore, finalScore }) };
};

const seedAttendance = async (prisma, { section, semester, teacher, studentIds, sessionTotal, random, absentProne }) => {
  const firstDate = firstWeekday(semester.startDate, section.dayOfWeek);
  for (let week = 0; week < sessionTotal; week += 1) {
    const session = await prisma.attendanceSession.create({
      data: {
        courseSectionId: section.id,
        sessionDate: addDays(firstDate, week * 7),
        sessionNo: 1,
        topic: `Buổi ${week + 1}`,
        createdById: teacher.id,
      },
    });
    const records = studentIds.map((studentId) => {
      const roll = random();
      let status = 'PRESENT';
      if (absentProne.has(studentId)) {
        if (roll < 0.45) status = 'ABSENT';
        else if (roll < 0.6) status = 'LATE';
      } else if (roll < 0.06) status = 'ABSENT';
      else if (roll < 0.12) status = 'LATE';
      else if (roll < 0.15) status = 'EXCUSED';
      return { sessionId: session.id, studentId, status, note: status === 'EXCUSED' ? 'Có giấy xin phép' : '' };
    });
    if (records.length) await prisma.attendanceRecord.createMany({ data: records });
  }
};

const pickTeacher = (teachers, subject, index) => {
  const sameFaculty = teachers.filter((teacher) => teacher.facultyId === subject.facultyId);
  const pool = sameFaculty.length ? sameFaculty : teachers;
  return pool[index % pool.length];
};

module.exports = async (prisma, base) => {
  const { teachers = [], students = [], subjects = [], semesters = {} } = base || {};
  const { closed, active } = semesters;
  if (!closed || !active || subjects.length < 8 || teachers.length < 2 || students.length < 5) {
    console.warn('Thiếu dữ liệu nền, bỏ qua seed học vụ');
    return;
  }

  const random = createRandom(2026);
  const activeStudents = students.filter((student) => student.status === 'ACTIVE');
  const sv001 = activeStudents[0];

  const closedSubjects = subjects.slice(0, 5);
  const closedSections = [];
  for (let i = 0; i < closedSubjects.length; i += 1) {
    const subject = closedSubjects[i];
    const teacher = pickTeacher(teachers, subject, i);
    const section = await createSection(prisma, { subject, semester: closed, teacher, slot: SLOTS[i], index: i });
    closedSections.push({ section, subject, teacher });
  }

  for (const [sectionIndex, { section, teacher }] of closedSections.entries()) {
    const members = activeStudents.filter((_, index) => (index + sectionIndex) % 4 !== 3);
    const studentIds = [];
    for (const [memberIndex, student] of members.entries()) {
      const enrollment = await prisma.enrollment.create({
        data: { studentId: student.id, courseSectionId: section.id, status: 'COMPLETED', registeredAt: closed.startDate },
      });
      const profile = student.id === sv001.id ? 8.2 : memberIndex % 9 === 4 ? 3.2 : 5.5 + random() * 3.5;
      const score = buildScore(random, profile, true);
      await prisma.score.create({ data: { enrollmentId: enrollment.id, ...score, isLocked: true } });
      studentIds.push(student.id);
    }
    const absentProne = new Set(members.filter((_, index) => index % 11 === 5).map((student) => student.id));
    await seedAttendance(prisma, { section, semester: closed, teacher, studentIds, sessionTotal: 6, random, absentProne });
  }

  const activePlan = [
    { subject: subjects[5], slot: SLOTS[0] },
    { subject: subjects[5], slot: SLOTS[6], suffix: '02' },
    { subject: subjects[6], slot: SLOTS[1] },
    { subject: subjects[7], slot: SLOTS[2] },
    { subject: subjects[8] || subjects[1], slot: SLOTS[3] },
    { subject: subjects[9] || subjects[2], slot: SLOTS[4] },
    { subject: subjects[10] || subjects[3], slot: { ...SLOTS[0] }, conflictWith: 0 },
    { subject: subjects[11] || subjects[4], slot: SLOTS[7], maxStudents: 2 },
    { subject: subjects[0], slot: SLOTS[8] },
  ];

  const activeSections = [];
  const usedTeacherSlots = [];
  for (let i = 0; i < activePlan.length; i += 1) {
    const plan = activePlan[i];
    let teacher = pickTeacher(teachers, plan.subject, i + 1);
    const clash = (candidate) =>
      usedTeacherSlots.some(
        (used) =>
          used.teacherId === candidate.id &&
          used.slot.dayOfWeek === plan.slot.dayOfWeek &&
          used.slot.startPeriod <= plan.slot.endPeriod &&
          plan.slot.startPeriod <= used.slot.endPeriod,
      );
    if (clash(teacher)) teacher = teachers.find((candidate) => !clash(candidate)) || teacher;
    usedTeacherSlots.push({ teacherId: teacher.id, slot: plan.slot });
    const section = await createSection(prisma, {
      subject: plan.subject,
      semester: active,
      teacher,
      slot: plan.slot,
      index: i,
      maxStudents: plan.maxStudents || 50,
      suffix: plan.suffix,
    });
    activeSections.push({ section, subject: plan.subject, teacher, plan });
  }

  const regularSections = activeSections.filter((item, index) => index !== 1 && index !== 6 && index !== 7 && index !== 8);
  const fullSection = activeSections[7];

  const activeEnrollments = new Map(activeSections.map((item) => [item.section.id, []]));
  for (const [studentIndex, student] of activeStudents.entries()) {
    const chosen = regularSections.filter((_, index) => (studentIndex + index) % 5 !== 4);
    if (student.id === sv001.id) chosen.splice(0, chosen.length, regularSections[0], regularSections[1], regularSections[2]);
    for (const item of chosen) {
      const dropped = student.id !== sv001.id && studentIndex % 13 === 7 && item === chosen[chosen.length - 1];
      const enrollment = await prisma.enrollment.create({
        data: {
          studentId: student.id,
          courseSectionId: item.section.id,
          status: dropped ? 'DROPPED' : 'REGISTERED',
          droppedAt: dropped ? new Date() : null,
        },
      });
      if (!dropped) activeEnrollments.get(item.section.id).push({ enrollment, student });
    }
  }

  for (const student of activeStudents.slice(1, 3)) {
    const enrollment = await prisma.enrollment.create({ data: { studentId: student.id, courseSectionId: fullSection.section.id } });
    activeEnrollments.get(fullSection.section.id).push({ enrollment, student });
  }

  for (const [sectionIndex, item] of activeSections.entries()) {
    const members = activeEnrollments.get(item.section.id);
    if (!members.length) continue;
    if (sectionIndex % 2 === 0) {
      for (const [memberIndex, { enrollment, student }] of members.entries()) {
        const profile = student.id === sv001.id ? 8 : memberIndex % 10 === 3 ? 3.5 : 5.5 + random() * 3.5;
        const score = buildScore(random, profile, false);
        await prisma.score.create({ data: { enrollmentId: enrollment.id, ...score } });
      }
    }
    const studentIds = members.map((member) => member.student.id);
    const absentProne = new Set(members.filter((_, index) => index % 7 === 3).map((member) => member.student.id));
    if (sectionIndex === 2) absentProne.add(sv001.id);
    await seedAttendance(prisma, {
      section: item.section,
      semester: active,
      teacher: item.teacher,
      studentIds,
      sessionTotal: 4 + (sectionIndex % 3),
      random,
      absentProne,
    });
  }

  console.log(`Seed học vụ: ${closedSections.length + activeSections.length} lớp học phần`);
};
