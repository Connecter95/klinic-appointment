const DoctorModel = require('../models').Doctor;
const {Op} = require('sequelize');
const errors = require('../errors');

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
        where: {requestedStartAt: dateRange}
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
            include: doctorIncludes(dateRange),
            distinct: true,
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
        const doctor = await DoctorModel.getById(req.params.id, {
            include: doctorIncludes(dateRange)
        });

        if (!doctor) return next(errors.notFound('Doctor', req.params.id));

        res.json(doctor);
    } catch (ex) {
        next(errors.database(ex));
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
