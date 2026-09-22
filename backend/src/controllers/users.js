const UserModel = require('../models').User;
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

        const result = await UserModel.getAllPaginated({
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
        const foundUser = await UserModel.getById(req.params.id);

        if (!foundUser) return next(errors.notFound('User', req.params.id));

        await res.json(foundUser);
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.create = async (req,res,next) => {
    try{
        const newUser = await UserModel.createOne(req.body);
        await res.json(newUser);
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.update = async (req,res,next) => {
    try{
        const foundUser = await UserModel.getById(req.params.id);
        
        if (!foundUser) return next(errors.notFound('User', req.params.id));

        const updatedUser = await UserModel.updateById(req.params.id, req.body);
        
        await res.json(updatedUser);       
    }
    catch (ex) {
        return next(errors.database(ex));
    }
}

exports.delete = async (req,res,next) => {
    try{
        const foundUser = await UserModel.getById(req.params.id);

        if (!foundUser) return next(errors.notFound('User', req.params.id));
        
        await UserModel.deleteById(req.params.id);
        await res.status(204);
        await res.end(); 
    }
    catch (ex) {
        await next(errors.database(ex));
    }
}