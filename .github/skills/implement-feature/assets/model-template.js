import mongoose from 'mongoose';

const ResourceNameSchema = new mongoose.Schema(
  {
    // TODO: define fields
    text: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const ResourceName = mongoose.model('ResourceName', ResourceNameSchema);
export default ResourceName;
