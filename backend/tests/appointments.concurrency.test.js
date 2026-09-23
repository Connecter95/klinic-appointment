const request = require('supertest');
const jwt = require('jsonwebtoken');
const {Op} = require('sequelize');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = require('../src/app');
const db = require('../src/models');
const {getAvailableSlots} = require('../src/services/appointmentAvailability');

const dateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const tokenFor = (userId) => jwt.sign({userId, role: 'patient'}, process.env.JWT_SECRET);

describe('appointment booking concurrency', () => {
    let testUsers = [];
    let testPatients = [];
    let createdAppointmentIds = [];
    let testDoctor;
    let testSchedule;
    let testSchedulePeriod;

    beforeAll(async () => {
        testUsers = await Promise.all([
            db.User.create({
                name: 'Concurrency Patient One',
                email: `concurrency-one-${Date.now()}@test.local`,
                passwordHash: 'not-used',
                role: 'patient'
            }),
            db.User.create({
                name: 'Concurrency Patient Two',
                email: `concurrency-two-${Date.now()}@test.local`,
                passwordHash: 'not-used',
                role: 'patient'
            })
        ]);
        testPatients = await Promise.all(testUsers.map((user) => db.Patient.create({
            userId: user.id,
            name: user.name,
            email: user.email,
            phone: '0000000000'
        })));
        testDoctor = await db.Doctor.create({
            name: 'Concurrency Test Doctor',
            specialization: 'General Practice',
            consultationMinutes: 30
        });
        const testDate = new Date();
        testDate.setDate(testDate.getDate() + 1);
        testSchedule = await db.DoctorSchedule.create({
            doctorId: testDoctor.id,
            dayOfWeek: testDate.getDay()
        });
        testSchedulePeriod = await db.DoctorSchedulePeriod.create({
            doctorScheduleId: testSchedule.id,
            startTime: '09:00:00',
            endTime: '10:00:00'
        });
    });

    afterAll(async () => {
        if (!testPatients.length) {
            await db.sequelize.close();
            return;
        }
        if (createdAppointmentIds.length) {
            await db.Appointment.destroy({where: {id: {[Op.in]: createdAppointmentIds}}, force: true});
        }
        await db.Patient.destroy({where: {id: {[Op.in]: testPatients.map((patient) => patient.id)}}, force: true});
        await db.User.destroy({where: {id: {[Op.in]: testUsers.map((user) => user.id)}}, force: true});
        if (testSchedulePeriod) await db.DoctorSchedulePeriod.destroy({where: {id: testSchedulePeriod.id}, force: true});
        if (testSchedule) await db.DoctorSchedule.destroy({where: {id: testSchedule.id}, force: true});
        if (testDoctor) await db.Doctor.destroy({where: {id: testDoctor.id}, force: true});
        await db.sequelize.close();
    });

    test('allows one request and rejects the concurrent duplicate with 409', async () => {
        const testDate = new Date();
        testDate.setDate(testDate.getDate() + 1);
        const selectedDoctor = testDoctor;
        const selectedSlot = (await getAvailableSlots(selectedDoctor.id, dateKey(testDate)))[0];

        expect(selectedDoctor).toBeDefined();
        expect(selectedSlot).toBeDefined();

        const payload = {
            doctorId: selectedDoctor.id,
            startAt: selectedSlot.startAt.toISOString(),
            endAt: selectedSlot.endAt.toISOString()
        };
        const responses = await Promise.all([
            request(app).post('/appointments').set('Authorization', `Bearer ${tokenFor(testUsers[0].id)}`).send(payload),
            request(app).post('/appointments').set('Authorization', `Bearer ${tokenFor(testUsers[1].id)}`).send(payload)
        ]);

        expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
        createdAppointmentIds.push(responses.find((response) => response.status === 201).body.id);
    });
});
