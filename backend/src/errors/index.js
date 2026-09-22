const createError = (status, message, exception) => {
    const error = new Error(message);
    error.status = status;

    if (exception) error.exception = exception;

    return error;
};

module.exports = {
    notFound: (modelName, id) =>
        createError(404, `${modelName} with id "${id}" was not found.`),

    duplicate: (field) =>
        createError(409, `${field} already exists.`),

    badRequest: (message = 'The request is invalid.') =>
        createError(400, message),

    unauthorized: (message = 'Authentication is required.') =>
        createError(401, message),

    forbidden: (message = 'You do not have permission to perform this action.') =>
        createError(403, message),

    database: (exception) =>
        createError(500, 'A database error has occurred.', exception),

    routeNotFound: () =>
        createError(404, "The requested API route doesn't exist.")
};