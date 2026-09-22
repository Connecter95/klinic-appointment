module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'Klinic Appointment API',
        version: '1.0.0',
        description: 'API for users, patients, doctors, schedules, and appointments.'
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local development server'
        }
    ],
    tags: [
        {name: 'Auth'},
        {name: 'Users'},
        {name: 'Doctors'},
        {name: 'Appointments'}
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        },
        parameters: {
            Id: {
                name: 'id',
                in: 'path',
                required: true,
                schema: {type: 'string', format: 'uuid'},
                example: '33333333-3333-4333-8333-333333333333'
            },
            Page: {
                name: 'page',
                in: 'query',
                schema: {type: 'integer', minimum: 1, default: 1},
                example: 1
            },
            Limit: {
                name: 'limit',
                in: 'query',
                schema: {type: 'integer', minimum: 1, maximum: 100, default: 10},
                example: 10
            }
        },
        schemas: {
            Error: {
                type: 'object',
                properties: {
                    err: {
                        type: 'object',
                        properties: {
                            message: {type: 'string', example: 'Doctor with id "..." was not found.'}
                        }
                    }
                }
            },
            User: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    name: {type: 'string', example: 'Demo Patient'},
                    email: {type: 'string', format: 'email', example: 'demo.patient@example.com'},
                    role: {type: 'string', enum: ['patient', 'receptionist'], example: 'patient'},
                    createdAt: {type: 'string', format: 'date-time'},
                    updatedAt: {type: 'string', format: 'date-time'},
                    patient: {$ref: '#/components/schemas/Patient'}
                }
            },
            UserInput: {
                type: 'object',
                required: ['name', 'email', 'passwordHash', 'role'],
                properties: {
                    name: {type: 'string', example: 'Demo Patient'},
                    email: {type: 'string', format: 'email', example: 'demo.patient@example.com'},
                    passwordHash: {type: 'string', writeOnly: true, example: '$2b$10$example-hashed-password'},
                    role: {type: 'string', enum: ['patient', 'receptionist'], example: 'patient'}
                }
            },
            Patient: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    userId: {type: 'string', format: 'uuid'},
                    name: {type: 'string', example: 'Demo Patient'},
                    email: {type: 'string', format: 'email', example: 'demo.patient@example.com'},
                    phone: {type: 'string', example: '0123456789'}
                }
            },
            SchedulePeriod: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    doctorScheduleId: {type: 'string', format: 'uuid'},
                    startTime: {type: 'string', example: '09:00:00'},
                    endTime: {type: 'string', example: '17:00:00'}
                }
            },
            DoctorSchedule: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    doctorId: {type: 'string', format: 'uuid'},
                    dayOfWeek: {type: 'integer', minimum: 0, maximum: 6, example: 1},
                    periods: {
                        type: 'array',
                        items: {$ref: '#/components/schemas/SchedulePeriod'}
                    }
                }
            },
            ScheduleException: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    doctorId: {type: 'string', format: 'uuid'},
                    type: {type: 'string', enum: ['LEAVE', 'EMERGENCY'], example: 'LEAVE'},
                    startAt: {type: 'string', format: 'date-time'},
                    endAt: {type: 'string', format: 'date-time'},
                    reason: {type: 'string', example: 'Public holiday'}
                }
            },
            Doctor: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    name: {type: 'string', example: 'Dr. Demo'},
                    specialization: {type: 'string', example: 'General Practice'},
                    consultationMinutes: {type: 'integer', enum: [15, 30], example: 30},
                    schedules: {type: 'array', items: {$ref: '#/components/schemas/DoctorSchedule'}},
                    scheduleExceptions: {type: 'array', items: {$ref: '#/components/schemas/ScheduleException'}},
                    appointments: {type: 'array', items: {$ref: '#/components/schemas/Appointment'}}
                }
            },
            DoctorInput: {
                type: 'object',
                required: ['name', 'specialization', 'consultationMinutes'],
                properties: {
                    name: {type: 'string', example: 'Dr. Demo'},
                    specialization: {type: 'string', example: 'General Practice'},
                    consultationMinutes: {type: 'integer', enum: [15, 30], example: 30}
                }
            },
            Appointment: {
                type: 'object',
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    patientId: {type: 'string', format: 'uuid'},
                    doctorId: {type: 'string', format: 'uuid', nullable: true},
                    startAt: {type: 'string', format: 'date-time', nullable: true},
                    endAt: {type: 'string', format: 'date-time', nullable: true},
                    status: {type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed']},
                    patient: {$ref: '#/components/schemas/Patient'},
                    doctor: {$ref: '#/components/schemas/Doctor'}
                }
            },
            BookingInput: {
                type: 'object',
                required: ['patientId', 'doctorId', 'startAt'],
                properties: {
                    patientId: {type: 'string', format: 'uuid', example: '22222222-2222-4222-8222-222222222222'},
                    doctorId: {type: 'string', format: 'uuid', example: '33333333-3333-4333-8333-333333333333'},
                    startAt: {type: 'string', format: 'date-time', example: '2026-09-23T10:00:00.000Z'},
                    endAt: {type: 'string', format: 'date-time', example: '2026-09-23T10:30:00.000Z'}
                }
            },
            PaginatedUsers: {
                type: 'object',
                properties: {
                    rows: {type: 'array', items: {$ref: '#/components/schemas/User'}},
                    total: {type: 'integer', example: 1},
                    page: {type: 'integer', example: 1},
                    limit: {type: 'integer', example: 10},
                    totalPages: {type: 'integer', example: 1}
                }
            },
            PaginatedDoctors: {
                type: 'object',
                properties: {
                    rows: {type: 'array', items: {$ref: '#/components/schemas/Doctor'}},
                    total: {type: 'integer', example: 1},
                    page: {type: 'integer', example: 1},
                    limit: {type: 'integer', example: 10},
                    totalPages: {type: 'integer', example: 1}
                }
            },
            PaginatedAppointments: {
                type: 'object',
                properties: {
                    rows: {type: 'array', items: {$ref: '#/components/schemas/Appointment'}},
                    total: {type: 'integer', example: 1},
                    page: {type: 'integer', example: 1},
                    limit: {type: 'integer', example: 10},
                    totalPages: {type: 'integer', example: 1}
                }
            }
        }
    },
    paths: {
        '/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Sign in with email and password',
                requestBody: {
                    required: true,
                    content: {'application/json': {example: {email: 'patient@test.com', password: 'password'}}}
                },
                responses: {
                    200: {description: 'JWT and user profile'},
                    401: {description: 'Invalid credentials', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}
                }
            }
        },
        '/users': {
            get: {
                tags: ['Users'],
                summary: 'List users',
                parameters: [
                    {name: 'name', in: 'query', schema: {type: 'string'}, example: 'Demo'},
                    {name: 'email', in: 'query', schema: {type: 'string'}, example: 'example.com'},
                    {name: 'role', in: 'query', schema: {type: 'string', enum: ['patient', 'receptionist']}},
                    {$ref: '#/components/parameters/Page'},
                    {$ref: '#/components/parameters/Limit'}
                ],
                responses: {
                    200: {
                        description: 'Paginated users',
                        content: {'application/json': {schema: {$ref: '#/components/schemas/PaginatedUsers'}, example: {rows: [{id: '11111111-1111-4111-8111-111111111111', name: 'Demo Patient', email: 'demo.patient@example.com', role: 'patient', patient: {id: '22222222-2222-4222-8222-222222222222', phone: '0123456789'}}], total: 1, page: 1, limit: 10, totalPages: 1}}}
                    }
                }
            },
            // post: {
            //     tags: ['Users'],
            //     summary: 'Create a user',
            //     requestBody: {required: true, content: {'application/json': {schema: {$ref: '#/components/schemas/UserInput'}}}},
            //     responses: {201: {description: 'User created', content: {'application/json': {schema: {$ref: '#/components/schemas/User'}}}}, 500: {description: 'Database error', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}
            // }
        },
        '/users/{id}': {
            parameters: [{$ref: '#/components/parameters/Id'}],
            get: {tags: ['Users'], summary: 'Get a user', responses: {200: {description: 'User', content: {'application/json': {schema: {$ref: '#/components/schemas/User'}}}}, 404: {description: 'User not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}},
            // put: {tags: ['Users'], summary: 'Update a user', requestBody: {required: true, content: {'application/json': {schema: {$ref: '#/components/schemas/UserInput'}}}}, responses: {200: {description: 'Updated user', content: {'application/json': {schema: {$ref: '#/components/schemas/User'}}}}, 404: {description: 'User not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}},
            // delete: {tags: ['Users'], summary: 'Soft-delete a user', responses: {204: {description: 'User deleted'}, 404: {description: 'User not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}}
        },
        '/doctors': {
            get: {
                tags: ['Doctors'],
                summary: 'List doctors with schedules and future availability data',
                parameters: [
                    {name: 'name', in: 'query', schema: {type: 'string'}},
                    {name: 'specialization', in: 'query', schema: {type: 'string'}},
                    {name: 'from', in: 'query', schema: {type: 'string', format: 'date-time'}, description: 'Defaults to today.'},
                    {name: 'to', in: 'query', schema: {type: 'string', format: 'date-time'}},
                    {$ref: '#/components/parameters/Page'},
                    {$ref: '#/components/parameters/Limit'}
                ],
                responses: {200: {description: 'Paginated doctors', content: {'application/json': {schema: {$ref: '#/components/schemas/PaginatedDoctors'}, example: {rows: [{id: '33333333-3333-4333-8333-333333333333', name: 'Dr. Demo', specialization: 'General Practice', consultationMinutes: 30, schedules: [{dayOfWeek: 1, periods: [{startTime: '09:00:00', endTime: '17:00:00'}]}], scheduleExceptions: [], appointments: []}], total: 1, page: 1, limit: 10, totalPages: 1}}}}}
            },
            // post: {
            //     tags: ['Doctors'],
            //     summary: 'Create a doctor',
            //     requestBody: {
            //         required: true,
            //         content: {'application/json': {schema: {$ref: '#/components/schemas/DoctorInput'}}}
            //     },
            //     responses: {
            //         201: {
            //             description: 'Doctor created',
            //             content: {'application/json': {schema: {$ref: '#/components/schemas/Doctor'}}}
            //         }
            //     }
            // }
        },
        '/doctors/{id}': {
            parameters: [{$ref: '#/components/parameters/Id'}],
            get: {tags: ['Doctors'], summary: 'Get a doctor with schedules and appointments', responses: {200: {description: 'Doctor', content: {'application/json': {schema: {$ref: '#/components/schemas/Doctor'}}}}, 404: {description: 'Doctor not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}},
            // put: {tags: ['Doctors'], summary: 'Update a doctor', requestBody: {required: true, content: {'application/json': {schema: {$ref: '#/components/schemas/DoctorInput'}}}}, responses: {200: {description: 'Updated doctor', content: {'application/json': {schema: {$ref: '#/components/schemas/Doctor'}}}}}},
            // delete: {tags: ['Doctors'], summary: 'Soft-delete a doctor', responses: {204: {description: 'Doctor deleted'}}}
        },
        '/doctors/{id}/available-slots': {
            get: {
                tags: ['Doctors'],
                summary: 'Get available appointment slots for a doctor',
                parameters: [
                    {$ref: '#/components/parameters/Id'},
                    {name: 'from', in: 'query', required: true, schema: {type: 'string', format: 'date'}, example: '2026-09-23'},
                    {name: 'to', in: 'query', required: true, schema: {type: 'string', format: 'date'}, example: '2026-10-10'}
                ],
                responses: {
                    200: {
                        description: 'Available slots',
                        content: {'application/json': {example: {doctorId: '33333333-3333-4333-8333-333333333333', date: '2026-09-23', slots: [{startAt: '2026-09-23T09:00:00.000Z', endAt: '2026-09-23T09:30:00.000Z'}]}}}
                    },
                    404: {description: 'Doctor not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}
                }
            }
        },
        '/appointments': {
            get: {
                tags: ['Appointments'],
                summary: 'List appointments',
                parameters: [
                    {name: 'status', in: 'query', schema: {type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed']}},
                    {name: 'patientId', in: 'query', schema: {type: 'string', format: 'uuid'}},
                    {name: 'doctorId', in: 'query', schema: {type: 'string', format: 'uuid'}},
                    {$ref: '#/components/parameters/Page'},
                    {$ref: '#/components/parameters/Limit'}
                ],
                responses: {200: {description: 'Paginated appointments', content: {'application/json': {schema: {$ref: '#/components/schemas/PaginatedAppointments'}, example: {rows: [{id: '66666666-6666-4666-8666-666666666666', patientId: '22222222-2222-4222-8222-222222222222', doctorId: '33333333-3333-4333-8333-333333333333', startAt: '2026-09-23T10:00:00.000Z', endAt: '2026-09-23T10:30:00.000Z', status: 'pending'}], total: 1, page: 1, limit: 10, totalPages: 1}}}}}
            },
            post: {
                tags: ['Appointments'],
                summary: 'Book an available doctor slot for a patient',
                requestBody: {
                    required: true,
                    content: {'application/json': {schema: {$ref: '#/components/schemas/BookingInput'}, example: {patientId: '22222222-2222-4222-8222-222222222222', doctorId: '33333333-3333-4333-8333-333333333333', startAt: '2026-09-23T10:00:00.000Z', endAt: '2026-09-23T10:30:00.000Z'}}}
                },
                responses: {
                    201: {
                        description: 'Appointment created',
                        content: {'application/json': {schema: {$ref: '#/components/schemas/Appointment'}}}
                    }
                }
            }
        },
        '/appointments/{id}': {
            parameters: [{$ref: '#/components/parameters/Id'}],
            get: {tags: ['Appointments'], summary: 'Get an appointment', responses: {200: {description: 'Appointment', content: {'application/json': {schema: {$ref: '#/components/schemas/Appointment'}}}}, 404: {description: 'Appointment not found', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}}},
            put: {
                tags: ['Appointments'],
                summary: 'Update an appointment',
                requestBody: {
                    required: true,
                    content: {'application/json': {schema: {$ref: '#/components/schemas/BookingInput'}}}
                },
                responses: {
                    200: {
                        description: 'Updated appointment',
                        content: {'application/json': {schema: {$ref: '#/components/schemas/Appointment'}}}
                    }
                }
            },
            delete: {tags: ['Appointments'], summary: 'Soft-delete an appointment', responses: {204: {description: 'Appointment deleted'}}}
        },
        '/appointments/{id}/assign': {
            patch: {
                tags: ['Appointments'],
                summary: 'Assign a doctor and available time slot',
                parameters: [{$ref: '#/components/parameters/Id'}],
                requestBody: {
                    required: true,
                    content: {'application/json': {example: {doctorId: '33333333-3333-4333-8333-333333333333', startAt: '2026-09-23T09:00:00.000Z', endAt: '2026-09-23T09:30:00.000Z'}}}
                },
                responses: {
                    200: {description: 'Appointment assigned and awaiting patient confirmation', content: {'application/json': {schema: {$ref: '#/components/schemas/Appointment'}}}},
                    409: {description: 'Time slot is unavailable', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}
                }
            }
        },
        '/appointments/{id}/confirm': {
            patch: {
                tags: ['Appointments'],
                summary: 'Confirm an assigned appointment',
                parameters: [{$ref: '#/components/parameters/Id'}],
                responses: {
                    200: {description: 'Appointment confirmed', content: {'application/json': {schema: {$ref: '#/components/schemas/Appointment'}}}},
                    400: {description: 'Appointment is not ready for confirmation', content: {'application/json': {schema: {$ref: '#/components/schemas/Error'}}}}
                }
            }
        }
    }
};
