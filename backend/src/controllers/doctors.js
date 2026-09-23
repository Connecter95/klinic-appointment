const DoctorModel = require('../models').Doctor;
const {Op} = require('sequelize');
const errors = require('../errors');
const {getAvailableSlots, getAvailableSlotsInRange} = require('../services/appointmentAvailability');

const startOfToday = () => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
};

const dateWindow = (from, to) => {
    const start = from ? new Date(from) : startOfToday();
    const end = to ? new Date(to) : null;

    if (Number.isNaN(start.getTime()) || (end && Number.isNaN(end.getTime()))) {
        throw errors.badRequest('The from and to dates must be valid dates.');
    }

    const range = {[Op.gte]: start};
    if (end) range[Op.lte] = end;

    return range;
};

const doctorIncludes = (dateRange) => [
    {
        association: 'schedules',
        required: false,
        include: [{
            association: 'periods',
            required: false
        }]
    },
    {
        association: 'scheduleExceptions',
        required: false,
        where: {startAt: dateRange}
    },
    {
        association: 'appointments',
        required: false,
        where: {startAt: dateRange}
    }
];

exports.getAll = async (req, res, next) => {
    try {
        const where = {};
        const {name, specialization, from, to, page, limit} = req.query;
        const dateRange = dateWindow(from, to);

        if (name) where.name = {[Op.like]: `%${name}%`};
        if (specialization) where.specialization = {[Op.like]: `%${specialization}%`};

        const result = await DoctorModel.getAllPaginated({
            where,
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
        const dateRange = dateWindow(req.query.from, req.query.to);
        const include = req.user.role === 'receptionist'
            ? doctorIncludes(dateRange)
            : [{
                association: 'schedules',
                required: false,
                include: [{association: 'periods', required: false}]
            }];
        const doctor = await DoctorModel.getById(req.params.id, {include});

        if (!doctor) return next(errors.notFound('Doctor', req.params.id));

        res.json(doctor);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.getAvailableSlots = async (req, res, next) => {
    try {
        const {date, from, to} = req.query;

        if (!date && (!from || !to)) {
            return next(errors.badRequest('from and to dates are required.'));
        }

        const availability = date
            ? [{date, slots: await getAvailableSlots(req.params.id, date)}]
            : await getAvailableSlotsInRange(req.params.id, from, to);

        if (availability === null) return next(errors.notFound('Doctor', req.params.id));

        res.json({
            doctorId: req.params.id,
            from: availability[0].date,
            to: availability[availability.length - 1].date,
            days: availability
        });
    } catch (ex) {
        next(ex.status ? ex : errors.database(ex));
    }
};

exports.create = async (req, res, next) => {
    try {
        const doctor = await DoctorModel.createOne(req.body);
        res.status(201).json(doctor);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.update = async (req, res, next) => {
    try {
        const doctor = await DoctorModel.updateById(req.params.id, req.body);

        if (!doctor) return next(errors.notFound('Doctor', req.params.id));

        res.json(doctor);
    } catch (ex) {
        next(errors.database(ex));
    }
};

exports.delete = async (req, res, next) => {
    try {
        const deleted = await DoctorModel.deleteById(req.params.id);

        if (!deleted) return next(errors.notFound('Doctor', req.params.id));

        res.status(204).end();
    } catch (ex) {
        next(errors.database(ex));
    }
};
