import { Router, Request, Response } from 'express';
import { getDb } from '../database';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const db = getDb();
  db.all(
    `SELECT s.*, hp.name as params_name 
     FROM leakage_snapshots s 
     LEFT JOIN hydraulic_params hp ON s.params_id = hp.id 
     ORDER BY s.created_at DESC 
     LIMIT 50`,
    [],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    }
  );
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  db.get(
    `SELECT s.*, hp.name as params_name 
     FROM leakage_snapshots s 
     LEFT JOIN hydraulic_params hp ON s.params_id = hp.id 
     WHERE s.id = ?`,
    [req.params.id],
    (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (!row) {
        res.status(404).json({ error: '快照未找到' });
        return;
      }
      res.json(row);
    }
  );
});

router.post('/', (req: Request, res: Response) => {
  const { params_id, pressure_diff, seal_wear, leakage_rate, friction_force, temperature, notes } = req.body;
  const db = getDb();
  
  const sql = `
    INSERT INTO leakage_snapshots 
    (params_id, pressure_diff, seal_wear, leakage_rate, friction_force, temperature, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(
    sql,
    [params_id || null, pressure_diff, seal_wear, leakage_rate, friction_force, temperature || 40, notes || ''],
    function(this: any, err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({
        id: this.lastID,
        params_id,
        pressure_diff,
        seal_wear,
        leakage_rate,
        friction_force,
        temperature,
        notes
      });
    }
  );
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  db.run('DELETE FROM leakage_snapshots WHERE id = ?', [req.params.id], function(this: any, err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: '快照未找到' });
      return;
    }
    res.json({ message: '删除成功' });
  });
});

export default router;
