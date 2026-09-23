const AppointmentModel = require('../models').Appointment;
const PatientModel = require('../models').Patient;
const DoctorModel = require('../models').Doctor;
const db = require('../models');
const {Op} = require('sequelize');
const errors = require('../errors');
const {assertAvailableSlot, getAvailableSlotsInRange} = require('../services/appointmentAvailability');

const bookingConflict = () => errors.duplicate('The doctor time slot');

const appointmentIncludes = [
    {association: 'patient'},
    {association: 'doctor'}
];

exports.getAll = async (req, res, next) => {
    try {
        const where = {};
        const {status, patientId, doctorId, from, to, page, limit} = req.query;

        if (req.user.role === 'patient') {
            const patient = await PatientModel.findOne({where: {userId: req.user.userId}});
            if (!patient) return next(errors.notFound('Patient', req.user.userId));
            where.patientId = patient.id;
        }

        if (status) where.status = status;
        if (patientId && req.user.role === 'receptionist') where.patientId = patientId;
        if (doctorId) where.doctorId = doctorId;
        if (from || to) {
            const start = from ? new Date(`${from}T00:00:00.000Z`) : null;
            const end = to ? new Date(`${to}T00:00:00.000Z`) : null;
            if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
                return next(errors.badRequest('from and to must be valid dates.'));
            }
            if (start && end && start > end) {
                return next(errors.badRequest('from must be before or equal to to.'));
            }
            where.startAt = {};
            if (start) where.startAt[Op.gte] = start;
            if (end) where.startAt[Op.lt] = new Date(end.getTime() + 86400000);
        }

        const result = await AppointmentModel.getAllPaginated({
            where,
            include: appointmentIncludes,
            order: [['startAt', 'ASC']],
            page,
            limit
        });

        res.json(result);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.getSchedule = async (req, res, next) => {
    try {
        const {from, to, doctorId, status = 'all'} = req.query;
        const allowedStatuses = ['all', 'open', 'pending', 'approved', 'rejected', 'cancelled', 'completed'];
        if (!from || !to) return next(errors.badRequest('from and to dates are required.'));
        if (!allowedStatuses.includes(status)) return next(errors.badRequest('status is not supported.'));

        const start = new Date(`${from}T00:00:00.000Z`);
        const end = new Date(`${to}T00:00:00.000Z`);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
            return next(errors.badRequest('from and to must be valid dates.'));
        }

        const doctors = await DoctorModel.findAll({
            where: doctorId ? {id: doctorId} : undefined,
            order: [['name', 'ASC']]
        });
        const appointments = status === 'open' ? [] : await AppointmentModel.findAll({
            where: {
                ...(doctorId ? {doctorId} : {}),
                ...(status !== 'all' ? {status} : {}),
                startAt: {[Op.gte]: start, [Op.lt]: new Date(end.getTime() + 86400000)}
            },
            include: appointmentIncludes,
            order: [['startAt', 'ASC']]
        });
        const bookings = appointments.map((appointment) => ({
            id: appointment.id,
            date: appointment.startAt.toISOString().slice(0, 10),
            startAt: appointment.startAt,
            endAt: appointment.endAt,
            status: 'booked',
            appointmentStatus: appointment.status,
            doctorId: appointment.doctorId,
            patientName: appointment.patient?.name || 'Patient',
            doctorName: appointment.doctor?.name || 'Unassigned doctor',
            statusLabel: appointment.status,
            note: appointment.patient?.phone || 'No patient note'
        }));
        const bookedKeys = new Set(bookings.map((slot) => `${slot.doctorId}|${slot.startAt.toISOString()}`));
        const openSlots = status === 'pending' || status === 'approved' || status === 'rejected' || status === 'cancelled' || status === 'completed'
            ? []
            : (await Promise.all(doctors.map(async (doctor) => {
                const days = await getAvailableSlotsInRange(doctor.id, from, to);
                return days.flatMap((day) => day.slots.map((slot) => ({
                    id: `open-${doctor.id}-${day.date}-${slot.startAt.toISOString()}`,
                    date: day.date,
                    startAt: slot.startAt,
                    endAt: slot.endAt,
                    status: 'open',
                    appointmentStatus: 'open',
                    doctorId: doctor.id,
                    durationMinutes: doctor.consultationMinutes,
                    patientName: '',
                    doctorName: doctor.name,
                    statusLabel: 'Available',
                    note: 'Open consultation slot'
                })));
            }))).flat().filter((slot) => !bookedKeys.has(`${slot.doctorId}|${slot.startAt.toISOString()}`));

        res.json({from, to, slots: [...bookings, ...openSlots].sort((left, right) => new Date(left.startAt) - new Date(right.startAt))});
    } catch (ex) {
        next(ex.status ? ex : errors.database(ex));
    }
};

exports.getById = async (req, res, next) => {
    try {
        const appointment = await AppointmentModel.getById(req.params.id, {
            include: appointmentIncludes
        });

        if (!appointment) return next(errors.notFound('Appointment', req.params.id));

        res.json(appointment);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.create = async (req, res, next) => {
    let transaction;

    try {
        const {doctorId, startAt, endAt} = req.body;

        if (!doctorId || !startAt) {
            return next(errors.badRequest('doctorId and startAt are required.'));
        }

        transaction = await db.sequelize.transaction();
        const patient = await PatientModel.findOne({
            where: {userId: req.user.userId},
            transaction
        });
        if (!patient) throw errors.notFound('Patient', req.user.userId);

        const existingAppointment = await AppointmentModel.findOne({
            where: {
                patientId: patient.id,
                status: ['pending']
            },
            transaction
        });
        if (existingAppointment) {
            throw errors.badRequest('A patient can only have one active appointment.');
        }

        const bookingStartAt = new Date(startAt);
        if (Number.isNaN(bookingStartAt.getTime())) {
            throw errors.badRequest('startAt must be a valid date.');
        }

        const slot = await assertAvailableSlot(doctorId, startAt, endAt, transaction);
        if (!slot) throw errors.notFound('Doctor', doctorId);

        const appointment = await AppointmentModel.createOne({
            patientId: patient.id,
            doctorId,
            startAt: slot.startAt,
            endAt: slot.endAt,
            status: 'pending'
        }, {transaction});

        await transaction.commit();
        res.status(201).json(appointment);
    } catch (ex) {
        if (transaction && !transaction.finished) await transaction.rollback();
        next(ex.name === 'SequelizeUniqueConstraintError'
            ? bookingConflict()
            : ex.status ? ex : errors.database(ex));
    }
};

exports.assign = async (req, res, next) => {
    let transaction;

    try {
        const {doctorId, startAt, endAt} = req.body;
        if (!doctorId || !startAt) {
            return next(errors.badRequest('doctorId and startAt are required.'));
        }

        transaction = await db.sequelize.transaction();
        const bookingStartAt = new Date(startAt);
        if (Number.isNaN(bookingStartAt.getTime())) {
            throw errors.badRequest('startAt must be a valid date.');
        }

        const appointment = await AppointmentModel.findByPk(req.params.id, {transaction, lock: transaction.LOCK.UPDATE});
        if (!appointment) {
            throw errors.notFound('Appointment', req.params.id);
        }

        if (appointment.status !== 'pending') {
            throw errors.badRequest('Only pending appointments can be assigned.');
        }

        const slot = await assertAvailableSlot(doctorId, startAt, endAt, transaction);
        if (!slot) {
            throw errors.notFound('Doctor', doctorId);
        }

        await appointment.update({doctorId, startAt: slot.startAt, endAt: slot.endAt}, {transaction});
        await transaction.commit();
        res.json(appointment);
    } catch (ex) {
        if (transaction && !transaction.finished) await transaction.rollback();
        next(ex.name === 'SequelizeUniqueConstraintError'
            ? bookingConflict()
            : ex.status ? ex : errors.database(ex));
    }
};

exports.confirm = async (req, res, next) => {
    try {
        const appointment = await AppointmentModel.findByPk(req.params.id);

        if (!appointment) return next(errors.notFound('Appointment', req.params.id));
        const patient = await PatientModel.findOne({where: {userId: req.user.userId}});
        if (!patient || appointment.patientId !== patient.id) {
            return next(errors.forbidden('You can only confirm your own appointment.'));
        }
        if (!appointment.doctorId || !appointment.startAt || !appointment.endAt) {
            return next(errors.badRequest('The appointment must be assigned to a doctor and time before confirmation.'));
        }
        if (appointment.status !== 'pending') {
            return next(errors.badRequest('Only pending appointments can be confirmed.'));
        }

        const confirmed = await appointment.update({status: 'approved'});
        res.json(confirmed);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.update = async (req, res, next) => {
    try {
        const appointment = await AppointmentModel.updateById(req.params.id, req.body);

        if (!appointment) return next(errors.notFound('Appointment', req.params.id));

        res.json(appointment);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.delete = async (req, res, next) => {
    try {
        const deleted = await AppointmentModel.deleteById(req.params.id);

        if (!deleted) return next(errors.notFound('Appointment', req.params.id));

        res.status(204).end();
    } catch (ex) {
        next(errors.database(ex));
    }
};
