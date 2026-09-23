const {Op} = require('sequelize');
const db = require('../models');

const activeStatuses = ['pending', 'approved'];

const localDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const toDate = (value, fieldName) => {
    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {
        const error = new Error(`${fieldName} must be a valid date.`);
        error.status = 400;
        throw error;
    }

    return date;
};

const getDateBounds = (dateValue) => {
    const date = toDate(`${dateValue}T00:00:00`, 'date');
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);

    return {date, start, end};
};

const getDoctor = (doctorId) => db.Doctor.findByPk(doctorId, {
    include: [{
        association: 'schedules',
        where: {dayOfWeek: db.sequelize.literal('DAYOFWEEK(?) - 1')},
        required: false,
        include: [{association: 'periods', required: false}]
    }]
});

const isOverlapping = (startAt, endAt, appointment) =>
    new Date(startAt) < new Date(appointment.endAt) &&
    new Date(endAt) > new Date(appointment.startAt);

const getAvailableSlotsForDate = async (doctorId, dateValue, transaction) => {
    const {date, start, end} = getDateBounds(dateValue);
    const doctor = await db.Doctor.findByPk(doctorId, {transaction});

    if (!doctor) return null;

    const dayOfWeek = date.getDay();
    const schedules = await db.DoctorSchedule.findAll({
        where: {doctorId, dayOfWeek},
        include: [{association: 'periods'}],
        transaction
    });
    const exceptions = await db.DoctorScheduleException.findAll({
        where: {
            doctorId,
            startAt: {[Op.lt]: end},
            endAt: {[Op.gt]: start}
        },
        transaction
    });
    const appointments = await db.Appointment.findAll({
        where: {
            doctorId,
            status: {[Op.in]: activeStatuses},
            startAt: {[Op.lt]: end},
            endAt: {[Op.gt]: start}
        },
        transaction
    });

    const slots = [];
    const duration = doctor.consultationMinutes * 60 * 1000;

    for (const schedule of schedules) {
        for (const period of schedule.periods) {
            const periodStart = new Date(`${dateValue}T${period.startTime}`);
            const periodEnd = new Date(`${dateValue}T${period.endTime}`);

            for (let slotStart = periodStart; slotStart.getTime() + duration <= periodEnd.getTime(); slotStart = new Date(slotStart.getTime() + duration)) {
                const slotEnd = new Date(slotStart.getTime() + duration);
                const blockedByException = exceptions.some(exception =>
                    isOverlapping(slotStart, slotEnd, exception)
                );
                if (!blockedByException && !appointments.some(appointment => isOverlapping(slotStart, slotEnd, appointment))) {
                    slots.push({startAt: slotStart, endAt: slotEnd});
                }
            }
        }
    }

    return slots;
};

const getAvailableSlots = (doctorId, dateValue, transaction) =>
    getAvailableSlotsForDate(doctorId, dateValue, transaction);

const getAvailableSlotsInRange = async (doctorId, fromValue, toValue, transaction) => {
    if (!fromValue || !toValue) {
        const error = new Error('from and to dates are required.');
        error.status = 400;
        throw error;
    }

    const from = toDate(`${fromValue}T00:00:00`, 'from');
    const to = toDate(`${toValue}T00:00:00`, 'to');
    const dayCount = Math.floor((to - from) / (24 * 60 * 60 * 1000)) + 1;

    if (to < from) {
        const error = new Error('to must be on or after from.');
        error.status = 400;
        throw error;
    }

    if (dayCount > 30) {
        const error = new Error('The availability range cannot exceed 30 days.');
        error.status = 400;
        throw error;
    }

    const results = [];
    for (let index = 0; index < dayCount; index++) {
        const date = new Date(from);
        date.setDate(from.getDate() + index);
        const dateValue = localDateKey(date);
        const slots = await getAvailableSlotsForDate(doctorId, dateValue, transaction);

        if (slots === null) return null;

        results.push({date: dateValue, slots});
    }

    return results;
};

const assertAvailableSlot = async (doctorId, startAtValue, endAtValue, transaction) => {
    const startAt = toDate(startAtValue, 'startAt');
    const doctor = await db.Doctor.findByPk(doctorId, {transaction});

    if (!doctor) return null;

    const endAt = endAtValue
        ? toDate(endAtValue, 'endAt')
        : new Date(startAt.getTime() + doctor.consultationMinutes * 60 * 1000);

    if (endAt <= startAt) {
        const error = new Error('endAt must be after startAt.');
        error.status = 400;
        throw error;
    }

    const slots = await getAvailableSlots(doctorId, localDateKey(startAt), transaction);
    const matchingSlot = slots.find(slot =>
        slot.startAt.getTime() === startAt.getTime() && slot.endAt.getTime() === endAt.getTime()
    );

    if (!matchingSlot) {
        const error = new Error('The selected doctor time slot is not available.');
        error.status = 409;
        throw error;
    }

    return {startAt, endAt};
};

module.exports = {
    getAvailableSlots,
    getAvailableSlotsInRange,
    assertAvailableSlot
};
