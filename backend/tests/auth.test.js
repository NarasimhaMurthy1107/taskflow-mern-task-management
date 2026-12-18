const request = require('supertest');
const app = require('../app');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('Health Check & Authentication API', () => {
  const sampleUser = {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  };

  it('GET /api/health returns OK and connected database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('OK');
    expect(res.body.database).toBe('connected');
  });

  it('1. Registers a new user successfully and sets HTTP-only cookie without returning password', async () => {
    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(sampleUser.email);
    expect(res.body.user.name).toBe(sampleUser.name);
    expect(res.body.user.password).toBeUndefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((c) => c.startsWith('token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('2. Rejects duplicate email registration with 409 status', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('3. Logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: sampleUser.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(sampleUser.email);
    expect(res.body.user.password).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('4. Rejects login with an invalid password', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('5. Rejects login and registration with missing credentials', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
    });
    expect(loginRes.statusCode).toBe(400);
    expect(loginRes.body.success).toBe(false);

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Missing Password',
      email: 'missing@example.com',
    });
    expect(registerRes.statusCode).toBe(400);
    expect(registerRes.body.success).toBe(false);
  });

  it('6. Blocks unauthorized access to protected routes without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('7. Rejects requests with an invalid JWT', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['token=invalid.jwt.token']);

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('Returns current user profile with valid auth cookie and clears cookie on logout', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(sampleUser);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe(sampleUser.email);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.statusCode).toBe(200);

    const afterLogoutMe = await agent.get('/api/auth/me');
    expect(afterLogoutMe.statusCode).toBe(401);
  });
});
