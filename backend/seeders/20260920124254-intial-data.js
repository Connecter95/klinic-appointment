const { faker } = require('@faker-js/faker');
const bcrypt = require('bcryptjs');

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function formatDate(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function addMinutes(date, minutes) {
  const result = new Date(date);
  result.setMinutes(result.getMinutes() + minutes);
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function dateAtTime(date, hours, minutes = 0) {
  const result = new Date(date);

  result.setHours(hours, minutes, 0, 0);

  return result;
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

/**
 * Generate 4–6 working days.
 *
 * 0 = Sunday
 * 1 = Monday
 * ...
 * 6 = Saturday
 */
function generateWorkingDays() {
  const possibleDays = [1, 2, 3, 4, 5, 6];

  const numberOfDays = randomInt(4, 6);

  return shuffle(possibleDays)
    .slice(0, numberOfDays)
    .sort((a, b) => a - b);
}

/**
 * Generate daily working periods.
 *
 * 09:00 - 13:00
 * 14:00 - 17:00
 */
function generatePeriods() {
  return [
    {
      start_time: '09:00:00',
      end_time: '13:00:00',
    },
    {
      start_time: '14:00:00',
      end_time: '17:00:00',
    },
  ];
}

/**
 * Generate slots for a doctor on a specific date.
 */
function generateSlotsForDate(
  date,
  scheduleByDay,
  consultationMinutes
) {
  const dayOfWeek = date.getDay();

  const periods = scheduleByDay.get(dayOfWeek);

  if (!periods) {
    return [];
  }

  const slots = [];

  for (const period of periods) {
    const [startHour, startMinute] =
      period.start_time.split(':').map(Number);

    const [endHour, endMinute] =
      period.end_time.split(':').map(Number);

    let slotStart = dateAtTime(
      date,
      startHour,
      startMinute
    );

    const periodEnd = dateAtTime(
      date,
      endHour,
      endMinute
    );

    while (
      addMinutes(slotStart, consultationMinutes) <=
      periodEnd
    ) {
      const slotEnd = addMinutes(
        slotStart,
        consultationMinutes
      );

      slots.push({
        start: new Date(slotStart),
        end: new Date(slotEnd),
      });

      slotStart = slotEnd;
    }
  }

  return slots;
}

/**
 * Generate 3–6 leave/emergency exceptions
 * for each doctor.
 */
function generateExceptions(
  doctorId,
  now,
  endDate
) {
  const exceptions = [];

  const count = randomInt(3, 6);

  const totalDays = Math.floor(
    (endDate.getTime() - now.getTime()) /
      (1000 * 60 * 60 * 24)
  );

  for (let i = 0; i < count; i++) {
    const randomDay = randomInt(
      0,
      totalDays
    );

    const exceptionDate = addDays(
      now,
      randomDay
    );

    const startHour = randomInt(9, 15);

    const startAt = dateAtTime(
      exceptionDate,
      startHour,
      randomItem([0, 30])
    );

    const durationHours = randomInt(2, 8);

    const endAt = addMinutes(
      startAt,
      durationHours * 60
    );

    if (endAt > endDate) {
      continue;
    }

    const type =
      Math.random() < 0.7
        ? 'LEAVE'
        : 'EMERGENCY';

    exceptions.push({
      id: faker.string.uuid(),

      doctor_id: doctorId,

      type,

      start_at: formatDate(startAt),

      end_at: formatDate(endAt),

      reason:
        type === 'LEAVE'
          ? randomItem([
              'Annual leave',
              'Personal leave',
              'Medical leave',
              'Family leave',
            ])
          : randomItem([
              'Emergency',
              'Urgent matter',
              'Doctor unavailable',
            ]),

      created_at: formatDate(now),

      updated_at: formatDate(now),

      deleted_at: null,
    });
  }

  return exceptions;
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    /*
     * ========================================================
     * 12 MONTHS FROM TODAY
     * ========================================================
     */

    const endDate = new Date(now);

    endDate.setFullYear(
      endDate.getFullYear() + 1
    );

    /*
     * ========================================================
     * 1. USERS
     * ========================================================
     *
     * 500 patient users
     * 1 receptionist user
     *
     * Total = 501 users
     */

    const passwordHash =
      await bcrypt.hash(
        'password',
        10
      );

    const patientUsers = [];

    const receptionistUserId =
      faker.string.uuid();

    /*
     * --------------------------------------------------------
     * Demo patient
     * --------------------------------------------------------
     */

    const demoPatientUserId =
      faker.string.uuid();

    patientUsers.push({
      id: demoPatientUserId,

      name: 'Demo Patient',

      email: 'patient@test.com',

      password_hash: passwordHash,

      role: 'patient',

      created_at: formatDate(now),

      updated_at: formatDate(now),

      deleted_at: null,
    });

    /*
     * --------------------------------------------------------
     * Generate another 499 patient users
     * --------------------------------------------------------
     */

    for (let i = 0; i < 499; i++) {
      patientUsers.push({
        id: faker.string.uuid(),

        name: faker.person.fullName(),

        email:
          faker.internet
            .email()
            .toLowerCase(),

        password_hash: passwordHash,

        role: 'patient',

        created_at: formatDate(now),

        updated_at: formatDate(now),

        deleted_at: null,
      });
    }

    /*
     * --------------------------------------------------------
     * Receptionist
     * --------------------------------------------------------
     */

    const receptionistUser = {
      id: receptionistUserId,

      name: 'Demo Receptionist',

      email: 'receptionist@test.com',

      password_hash: passwordHash,

      role: 'receptionist',

      created_at: formatDate(now),

      updated_at: formatDate(now),

      deleted_at: null,
    };

    await queryInterface.bulkInsert(
      'users',
      [
        ...patientUsers,
        receptionistUser,
      ]
    );

    /*
     * ========================================================
     * 2. PATIENTS
     * ========================================================
     *
     * Every patient has its own user_id.
     *
     * Total = 500 patients.
     */

    const patients = [];

    for (const user of patientUsers) {
      patients.push({
        id: faker.string.uuid(),

        user_id: user.id,

        name: user.name,

        email: user.email,

        phone: faker.phone.number(),

        created_at: formatDate(now),

        updated_at: formatDate(now),

        deleted_at: null,
      });
    }

    await queryInterface.bulkInsert(
      'patients',
      patients
    );

    /*
     * ========================================================
     * 3. DOCTORS
     * ========================================================
     *
     * Exactly 50 doctors.
     */

    const doctors = [];

    for (let i = 0; i < 50; i++) {
      doctors.push({
        id: faker.string.uuid(),

        name: faker.person.fullName(),

        specialization: randomItem([
          'General Practitioner',
          'Family Medicine',
          'Internal Medicine',
          'Cardiology',
          'Dermatology',
          'Pediatrics',
          'Orthopedics',
          'ENT',
          'Neurology',
          'Psychiatry',
        ]),

        consultation_minutes:
          randomItem([15, 30]),

        created_at: formatDate(now),

        updated_at: formatDate(now),

        deleted_at: null,
      });
    }

    await queryInterface.bulkInsert(
      'doctors',
      doctors
    );

    /*
     * ========================================================
     * 4. DOCTOR WEEKLY SCHEDULES
     * ========================================================
     *
     * Each doctor gets 4–6 working days.
     */

    const doctorSchedules = [];

    const doctorScheduleMap = new Map();

    for (const doctor of doctors) {
      const workingDays =
        generateWorkingDays();

      const schedules = [];

      for (const dayOfWeek of workingDays) {
        const schedule = {
          id: faker.string.uuid(),

          doctor_id: doctor.id,

          day_of_week: dayOfWeek,

          created_at: formatDate(now),

          updated_at: formatDate(now),

          deleted_at: null,
        };

        doctorSchedules.push(schedule);

        schedules.push(schedule);
      }

      doctorScheduleMap.set(
        doctor.id,
        schedules
      );
    }

    await queryInterface.bulkInsert(
      'doctor_schedules',
      doctorSchedules
    );

    /*
     * ========================================================
     * 5. DOCTOR SCHEDULE PERIODS
     * ========================================================
     *
     * Every working day:
     *
     * 09:00 - 13:00
     * 14:00 - 17:00
     */

    const doctorSchedulePeriods = [];

    for (const schedule of doctorSchedules) {
      const periods =
        generatePeriods();

      for (const period of periods) {
        doctorSchedulePeriods.push({
          id: faker.string.uuid(),

          doctor_schedule_id:
            schedule.id,

          start_time:
            period.start_time,

          end_time:
            period.end_time,

          created_at: formatDate(now),

          updated_at: formatDate(now),

          deleted_at: null,
        });
      }
    }

    await queryInterface.bulkInsert(
      'doctor_schedule_periods',
      doctorSchedulePeriods
    );

    /*
     * ========================================================
     * 6. DOCTOR SCHEDULE EXCEPTIONS
     * ========================================================
     *
     * LEAVE / EMERGENCY
     */

    const doctorExceptions = [];

    for (const doctor of doctors) {
      const exceptions =
        generateExceptions(
          doctor.id,
          now,
          endDate
        );

      doctorExceptions.push(
        ...exceptions
      );
    }

    if (doctorExceptions.length > 0) {
      await queryInterface.bulkInsert(
        'doctor_schedule_exceptions',
        doctorExceptions
      );
    }

    /*
     * ========================================================
     * 7. GENERATE ALL AVAILABLE SLOTS
     * ========================================================
     *
     * Generate every possible appointment slot
     * across the entire 12-month period.
     */

    const allSlots = [];

    for (const doctor of doctors) {
      const schedules =
        doctorScheduleMap.get(
          doctor.id
        ) || [];

      /*
       * day_of_week -> periods
       */

      const scheduleByDay =
        new Map();

      for (const schedule of schedules) {
        scheduleByDay.set(
          schedule.day_of_week,
          generatePeriods()
        );
      }

      /*
       * Get exceptions belonging to this doctor.
       */

      const exceptions =
        doctorExceptions.filter(
          (exception) =>
            exception.doctor_id ===
            doctor.id
        );

      /*
       * Start at today.
       */

      let currentDate =
        new Date(now);

      currentDate.setHours(
        0,
        0,
        0,
        0
      );

      while (
        currentDate <= endDate
      ) {
        const slots =
          generateSlotsForDate(
            currentDate,
            scheduleByDay,
            doctor.consultation_minutes
          );

        for (const slot of slots) {
          /*
           * Check whether the slot overlaps
           * a leave/emergency exception.
           */

          const blocked =
            exceptions.some(
              (exception) => {
                const exceptionStart =
                  new Date(
                    exception.start_at
                  );

                const exceptionEnd =
                  new Date(
                    exception.end_at
                  );

                return overlaps(
                  slot.start,
                  slot.end,
                  exceptionStart,
                  exceptionEnd
                );
              }
            );

          if (blocked) {
            continue;
          }

          /*
           * Don't create appointments in the past.
           */

          if (slot.start < now) {
            continue;
          }

          allSlots.push({
            doctor_id:
              doctor.id,

            start:
              slot.start,

            end:
              slot.end,
          });
        }

        currentDate =
          addDays(
            currentDate,
            1
          );
      }
    }

    console.log(
      `Generated ${allSlots.length} available slots.`
    );

    /*
     * ========================================================
     * 8. RANDOMLY SELECT ~5,000 SLOTS
     * ========================================================
     *
     * Shuffle the COMPLETE 12-month slot pool.
     *
     * This ensures existing appointments are spread
     * throughout the year.
     */

    const shuffledSlots =
      shuffle(allSlots);

    const appointmentCount =
      Math.min(
        5000,
        shuffledSlots.length
      );

    const selectedSlots =
      shuffledSlots.slice(
        0,
        appointmentCount
      );

    /*
     * ========================================================
     * 9. CREATE APPOINTMENTS
     * ========================================================
     *
     * Randomly assign one of the 500 patients
     * to each appointment.
     */

    const appointments = [];

    for (
      let i = 0;
      i < selectedSlots.length;
      i++
    ) {
      const slot =
        selectedSlots[i];

      const patient =
        randomItem(patients);

      appointments.push({
        id: faker.string.uuid(),

        patient_id:
          patient.id,

        doctor_id:
          slot.doctor_id,

        requested_start_at:
          formatDate(
            slot.start
          ),

        requested_end_at:
          formatDate(
            slot.end
          ),

        start_at:
          formatDate(
            slot.start
          ),

        end_at:
          formatDate(
            slot.end
          ),

        status: 'approved',

        created_at:
          formatDate(
            slot.start
          ),

        updated_at:
          formatDate(
            slot.start
          ),

        deleted_at: null,
      });
    }

    /*
     * ========================================================
     * 10. INSERT APPOINTMENTS IN BATCHES
     * ========================================================
     */

    const batchSize = 500;

    for (
      let i = 0;
      i < appointments.length;
      i += batchSize
    ) {
      const batch =
        appointments.slice(
          i,
          i + batchSize
        );

      await queryInterface.bulkInsert(
        'appointments',
        batch
      );
    }

    /*
     * ========================================================
     * SUMMARY
     * ========================================================
     */

    console.log('');
    console.log(
      '=========================================='
    );

    console.log(
      'Seed completed successfully'
    );

    console.log(
      '=========================================='
    );

    console.log(
      `Users: ${patientUsers.length + 1}`
    );

    console.log(
      `Patients: ${patients.length}`
    );

    console.log(
      `Doctors: ${doctors.length}`
    );

    console.log(
      `Weekly schedules: ${doctorSchedules.length}`
    );

    console.log(
      `Schedule periods: ${doctorSchedulePeriods.length}`
    );

    console.log(
      `Exceptions: ${doctorExceptions.length}`
    );

    console.log(
      `Available slots: ${allSlots.length}`
    );

    console.log(
      `Existing appointments: ${appointments.length}`
    );

    console.log(
      '------------------------------------------'
    );

    console.log(
      'Patient: patient@test.com / password'
    );

    console.log(
      'Receptionist: receptionist@test.com / password'
    );

    console.log(
      '=========================================='
    );
  },

  async down(queryInterface) {
    /*
     * Reverse dependency order.
     */

    await queryInterface.bulkDelete(
      'appointments',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'doctor_schedule_exceptions',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'doctor_schedule_periods',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'doctor_schedules',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'doctors',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'patients',
      null,
      {}
    );

    await queryInterface.bulkDelete(
      'users',
      null,
      {}
    );
  },
};