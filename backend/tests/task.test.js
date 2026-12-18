const request = require('supertest');
const mongoose = require('mongoose');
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

const registerAndGetAgent = async (userOverrides = {}) => {
  const agent = request.agent(app);
  const userData = {
    name: 'Test User',
    email: `user_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`,
    password: 'Password123',
    confirmPassword: 'Password123',
    ...userOverrides,
  };
  await agent.post('/api/auth/register').send(userData);
  return agent;
};

describe('Task Management & Dashboard Statistics API', () => {
  it('1. Creates a new task successfully', async () => {
    const agent = await registerAndGetAgent();

    const res = await agent.post('/api/tasks').send({
      title: 'Design REST API endpoints',
      description: 'Implement auth and task CRUD routes',
      category: 'Projects',
      priority: 'High',
      status: 'In Progress',
      dueDate: '2027-01-15',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.task.title).toBe('Design REST API endpoints');
    expect(res.body.task.priority).toBe('High');
    expect(res.body.task.status).toBe('In Progress');
  });

  it('2. Retrieves all tasks for the authenticated user', async () => {
    const agent = await registerAndGetAgent();
    await agent.post('/api/tasks').send({ title: 'Task One', category: 'Work' });
    await agent.post('/api/tasks').send({ title: 'Task Two', category: 'Study' });

    const res = await agent.get('/api/tasks');
    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.tasks).toHaveLength(2);
  });

  it('3. Retrieves an individual task and handles invalid/missing IDs', async () => {
    const agent = await registerAndGetAgent();
    const createRes = await agent.post('/api/tasks').send({ title: 'Single Task' });
    const taskId = createRes.body.task._id;

    const getRes = await agent.get(`/api/tasks/${taskId}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.task.title).toBe('Single Task');

    const invalidRes = await agent.get('/api/tasks/not-a-valid-id');
    expect(invalidRes.statusCode).toBe(400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await agent.get(`/api/tasks/${missingId}`);
    expect(notFoundRes.statusCode).toBe(404);
  });

  it('4. Updates an existing task', async () => {
    const agent = await registerAndGetAgent();
    const createRes = await agent.post('/api/tasks').send({
      title: 'Initial Title',
      priority: 'Low',
    });
    const taskId = createRes.body.task._id;

    const updateRes = await agent.put(`/api/tasks/${taskId}`).send({
      title: 'Updated Title',
      priority: 'High',
      status: 'In Progress',
    });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.task.title).toBe('Updated Title');
    expect(updateRes.body.task.priority).toBe('High');
    expect(updateRes.body.task.status).toBe('In Progress');
  });

  it('5. Deletes an existing task', async () => {
    const agent = await registerAndGetAgent();
    const createRes = await agent.post('/api/tasks').send({ title: 'Delete Me' });
    const taskId = createRes.body.task._id;

    const deleteRes = await agent.delete(`/api/tasks/${taskId}`);
    expect(deleteRes.statusCode).toBe(200);

    const fetchRes = await agent.get(`/api/tasks/${taskId}`);
    expect(fetchRes.statusCode).toBe(404);
  });

  it('6. Updates task status via PATCH /api/tasks/:id/status', async () => {
    const agent = await registerAndGetAgent();
    const createRes = await agent.post('/api/tasks').send({ title: 'Complete Assessment' });
    const taskId = createRes.body.task._id;

    const patchRes = await agent
      .patch(`/api/tasks/${taskId}/status`)
      .send({ status: 'Completed' });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.task.status).toBe('Completed');
    expect(patchRes.body.task.completedAt).toBeTruthy();
  });

  it('7-9. Searches tasks and filters by priority and status', async () => {
    const agent = await registerAndGetAgent();

    await agent.post('/api/tasks').send({
      title: 'Prepare MongoDB Schema',
      description: 'Add indexes for user queries',
      priority: 'High',
      status: 'In Progress',
      category: 'Projects',
    });
    await agent.post('/api/tasks').send({
      title: 'Buy groceries',
      description: 'Milk and coffee',
      priority: 'Low',
      status: 'Pending',
      category: 'Personal',
    });

    const searchRes = await agent.get('/api/tasks?search=MongoDB');
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.count).toBe(1);
    expect(searchRes.body.tasks[0].title).toBe('Prepare MongoDB Schema');

    const priorityRes = await agent.get('/api/tasks?priority=High');
    expect(priorityRes.statusCode).toBe(200);
    expect(priorityRes.body.count).toBe(1);
    expect(priorityRes.body.tasks[0].priority).toBe('High');

    const statusRes = await agent.get('/api/tasks?status=Pending');
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.count).toBe(1);
    expect(statusRes.body.tasks[0].status).toBe('Pending');
  });

  it('10. Enforces user-specific task isolation across accounts', async () => {
    const userAAgent = await registerAndGetAgent({ email: 'usera@example.com' });
    const userBAgent = await registerAndGetAgent({ email: 'userb@example.com' });

    const createdByA = await userAAgent
      .post('/api/tasks')
      .send({ title: 'User A Confidential Task' });
    const taskId = createdByA.body.task._id;

    const listForB = await userBAgent.get('/api/tasks');
    expect(listForB.statusCode).toBe(200);
    expect(listForB.body.count).toBe(0);

    const getForB = await userBAgent.get(`/api/tasks/${taskId}`);
    expect(getForB.statusCode).toBe(403);

    const updateForB = await userBAgent.put(`/api/tasks/${taskId}`).send({ title: 'Hacked' });
    expect(updateForB.statusCode).toBe(403);

    const deleteForB = await userBAgent.delete(`/api/tasks/${taskId}`);
    expect(deleteForB.statusCode).toBe(403);
  });

  it('Calculates accurate dashboard statistics from real MongoDB tasks', async () => {
    const agent = await registerAndGetAgent();

    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 2);
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 2);

    // 1 Pending + Overdue
    await agent.post('/api/tasks').send({
      title: 'Overdue Task',
      status: 'Pending',
      priority: 'High',
      dueDate: yesterday.toISOString(),
    });

    // 1 In Progress + Upcoming
    await agent.post('/api/tasks').send({
      title: 'Active Task',
      status: 'In Progress',
      priority: 'Medium',
      dueDate: tomorrow.toISOString(),
    });

    // 2 Completed (one had past due date, should NOT count as overdue)
    await agent.post('/api/tasks').send({
      title: 'Done Task 1',
      status: 'Completed',
      priority: 'Low',
      dueDate: yesterday.toISOString(),
    });

    await agent.post('/api/tasks').send({
      title: 'Done Task 2',
      status: 'Completed',
      priority: 'High',
    });

    const statsRes = await agent.get('/api/tasks/stats');
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.success).toBe(true);

    const { stats } = statsRes.body;
    expect(stats.totalTasks).toBe(4);
    expect(stats.pendingTasks).toBe(1);
    expect(stats.inProgressTasks).toBe(1);
    expect(stats.completedTasks).toBe(2);
    expect(stats.overdueTasks).toBe(1);
    expect(stats.completionPercentage).toBe(50);
    expect(stats.weeklyCompletion).toHaveLength(7);
    expect(stats.recentTasks).toHaveLength(4);
    expect(stats.upcomingDeadlines).toHaveLength(1);
  });
});
