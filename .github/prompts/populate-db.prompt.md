---
description: "Seed the database with sample data. Optionally reset (wipe) all collections first."
name: populate-db
argument-hint: "reset — wipe all data before seeding (optional)"
agent: agent
---

Seed the DevAnswers database with sample data.

1. Verify `.env` exists and `MONGODB_URI` is set. If missing, tell the user and stop.
2. If the argument is `reset`, drop all collections first by running:
   ```
   node -e "
   import('./db.js').then(({ connectDB, disconnectDB }) => connectDB().then(async () => {
     const mongoose = (await import('mongoose')).default;
     await Promise.all(Object.values(mongoose.connection.collections).map(c => c.deleteMany({})));
     console.log('Collections cleared.');
     await disconnectDB();
   }));
   "
   ```
3. Run `npm run populate` to seed the database.
4. Report how many documents were inserted from the script output.
