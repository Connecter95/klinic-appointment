const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models').User;
const errors = require('../errors');

exports.login = async (req, res, next) => {
    try {
        const {email, password} = req.body;

        if (!email || !password) {
            return next(errors.badRequest('email and password are required.'));
        }

        const user = await UserModel.scope('withPasswordHash').findOne({
            where: {email: email.toLowerCase().trim()},
            include: [{association: 'patient', required: false}]
        });

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return next(errors.unauthorized('Invalid email or password.'));
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) return next(errors.database(new Error('JWT_SECRET is not configured.')));

        const token = jwt.sign(
            {userId: user.id, role: user.role},
            secret,
            {expiresIn: '7d'}
        );

        const profile = user.toJSON();
        delete profile.passwordHash;

        res.json({token, user: profile});
    } catch (ex) {
        next(errors.database(ex));
    }
};
