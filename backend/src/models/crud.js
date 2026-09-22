const baseMethods = (Model) => {
    Model.getAll = (options = {}) => Model.findAll(options);

    Model.getAllPaginated = async (options = {}) => {
        const requestedPage = Number(options.page) || 1;
        const requestedLimit = Number(options.limit) || 10;
        const page = Math.max(1, Math.floor(requestedPage));
        const limit = Math.min(100, Math.max(1, Math.floor(requestedLimit)));
        const {page: ignoredPage, limit: ignoredLimit, ...queryOptions} = options;
        const {count, rows} = await Model.findAndCountAll({
            ...queryOptions,
            limit,
            offset: (page - 1) * limit
        });

        return {
            rows,
            total: count,
            page,
            limit,
            totalPages: Math.ceil(count / limit)
        };
    };

    Model.getById = (id, options = {}) => Model.findByPk(id, options);

    Model.createOne = (values, options = {}) => Model.create(values, options);

    Model.updateById = async (id, values, options = {}) => {
        const record = await Model.findByPk(id, options);

        if (!record) return null;

        return record.update(values, options);
    };

    Model.deleteById = async (id, options = {}) => {
        const record = await Model.findByPk(id, options);

        if (!record) return false;

        await record.destroy(options);
        return true;
    };

    return Model;
};

module.exports = baseMethods;
