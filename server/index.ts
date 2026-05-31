import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database';
import hydraulicParamsRouter from './routes/hydraulicParams';
import snapshotsRouter from './routes/snapshots';
import calculationRouter from './routes/calculation';
import timeSeriesRouter from './routes/timeseries';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

initDatabase();

app.use('/api/hydraulic-params', hydraulicParamsRouter);
app.use('/api/snapshots', snapshotsRouter);
app.use('/api/calculate', calculationRouter);
app.use('/api/timeseries', timeSeriesRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: '液压缸内泄漏模拟服务器运行正常' });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
