import { createApp } from './app.js';
import { startScheduler } from './scheduler.js';

const port = Number(process.env.PORT || 3000);
const app = createApp();
app.listen(port, () => console.log(`Us ♡ is listening on http://localhost:${port}`));
startScheduler();
