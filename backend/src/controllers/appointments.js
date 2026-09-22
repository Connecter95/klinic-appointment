const AppointmentModel = require('../models').Appointment;
const PatientModel = require('../models').Patient;
const db = require('../models');
const errors = require('../errors');
const {assertAvailableSlot} = require('../services/appointmentAvailability');

const bookingConflict = () => errors.duplicate('The doctor time slot');

const appointmentIncludes = [
    {association: 'patient'},
    {association: 'doctor'}
];

exports.getAll = async (req, res, next) => {
    try {
        const where = {};
        const {status, patientId, doctorId, page, limit} = req.query;

        if (status) where.status = status;
        if (patientId) where.patientId = patientId;
        if (doctorId) where.doctorId = doctorId;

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
