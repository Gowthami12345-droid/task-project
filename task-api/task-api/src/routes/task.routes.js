const express = require('express');
const {
  listTasks,
  getTask,
  createTask,
  updateTaskFull,
  updateTaskPartial,
  deleteTask
} = require('../controllers/task.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All task routes require a logged-in user (valid JWT cookie or Bearer token).
router.use(protect);

router.get('/', listTasks); // GET    /api/tasks
router.get('/:id', getTask); // GET    /api/tasks/:id
router.post('/', createTask); // POST   /api/tasks
router.put('/:id', updateTaskFull); // PUT    /api/tasks/:id
router.patch('/:id', updateTaskPartial); // PATCH  /api/tasks/:id
router.delete('/:id', deleteTask); // DELETE /api/tasks/:id

module.exports = router;

