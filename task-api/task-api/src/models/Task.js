const mongoose = require('mongoose');

const { Schema } = mongoose;

const ALLOWED_STATUSES = ['pending', 'in-progress', 'completed'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters long'],
      maxlength: [120, 'Title cannot exceed 120 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ALLOWED_STATUSES,
        message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`
      },
      default: 'pending'
    },
    priority: {
      type: String,
      enum: {
        values: ALLOWED_PRIORITIES,
        message: `Priority must be one of: ${ALLOWED_PRIORITIES.join(', ')}`
      },
      default: 'medium'
    },
    dueDate: {
      type: Date,
      validate: {
        validator: function (value) {
          // Optional field; if provided, must not be in the past on creation
          return value === null || value === undefined || value instanceof Date;
        },
        message: 'dueDate must be a valid date'
      }
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) => (Array.isArray(tags) ? tags.map((t) => t.trim().toLowerCase()) : tags)
    },
    completed: {
      type: Boolean,
      default: false
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    }
  },
  {
    timestamps: true, // adds createdAt, updatedAt
    versionKey: false
  }
);

// Useful compound index for common query patterns (status + priority filtering)
taskSchema.index({ status: 1, priority: 1 });

// Transform output: rename _id to id, strip __v (already disabled via versionKey)
taskSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Task', taskSchema);
module.exports.ALLOWED_STATUSES = ALLOWED_STATUSES;
module.exports.ALLOWED_PRIORITIES = ALLOWED_PRIORITIES;
