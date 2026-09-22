const jwt = require('jsonwebtoken');
const errors = require('../errors');

const requireAuth = (req, res, next) => {
    const header = req.get('authorization');
    const token = header && header.startsWith('Bearer ')
        ? header.slice(7)
        : null;

    if (!token) return next(errors.unauthorized());

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (ex) {
        next(errors.unauthorized('Invalid or expired token.'));
    }
};

const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(errors.forbidden('You do not have permission to perform this action.'));
    }

    next();
};

module.exports = {requireAuth, requireRole};
