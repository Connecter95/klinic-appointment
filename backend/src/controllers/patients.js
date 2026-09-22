const PatientModel = require('../models').Patient;
const db = require('../models');
const {Op} = require('sequelize');
const errors = require('../errors');

exports.getAll = async (req,res,next) => {
    try {
        const where = {};
        const {name, email, role, page, limit} = req.query;

        if (name) where.name = {[Op.like]: `%${name}%`};
        if (email) where.email = {[Op.like]: `%${email}%`};
        if (role) where.role = role;

        const result = await PatientModel.getAllPaginated({
            where,
            include: [{association: 'patient'}],
            page,
            limit
        });
        await res.json(result);
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.getById = async (req,res,next) => {
    try{
        const foundPatient = await PatientModel.getById(req.params.id);

        if (!foundPatient) return next(errors.notFound('Patient', req.params.id));

        await res.json(foundPatient);
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.create = async (req,res,next) => {
    try{
        const newPatient = await PatientModel.createOne(req.body);
        await res.json(newPatient);
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.update = async (req,res,next) => {
    try{
        const foundPatient = await PatientModel.getById(req.params.id);
        
        if (!foundPatient) return next(errors.notFound('Patient', req.params.id));

        const updatedPatient = await PatientModel.updateById(req.params.id, req.body);
        
        await res.json(updatedPatient);       
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.delete = async (req,res,next) => {
    try{
        const foundPatient = await PatientModel.getById(req.params.id);

        if (!foundPatient) return next(errors.notFound('Patient', req.params.id));

        await PatientModel.deleteById(req.params.id);
        await res.status(204);
        await res.end(); 
    }
    catch (ex) {
        await next(errors.database(ex));
    }
}
