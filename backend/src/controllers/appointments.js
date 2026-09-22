const AppointmentModel = require('../models').Appointment;
const errors = require('../errors');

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
            order: [['requestedStartAt', 'ASC']],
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
    try {
        const appointment = await AppointmentModel.createOne(req.body);
        res.status(201).json(appointment);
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
