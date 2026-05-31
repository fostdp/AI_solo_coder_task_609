import { Router, Request, Response } from 'express';
import { getDb } from '../database';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const db = getDb();
  db.all('SELECT * FROM hydraulic_params ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  db.get('SELECT * FROM hydraulic_params WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: '参数配置未找到' });
      return;
    }
    res.json(row);
  });
});

router.post('/', (req: Request, res: Response) => {
  const { name, pressure_diff, seal_wear, piston_diameter, seal_clearance, viscosity, seal_length } = req.body;
  const db = getDb();
  
  const sql = `
    INSERT INTO hydraulic_params 
    (name, pressure_diff, seal_wear, piston_diameter, seal_clearance, viscosity, seal_length)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(
    sql,
    [name, pressure_diff, seal_wear, piston_diameter || 100, seal_clearance || 0.02, viscosity || 0.03, seal_length || 20],
    function(this: any, err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({
        id: this.lastID,
        name,
        pressure_diff,
        seal_wear,
        piston_diameter,
        seal_clearance,
        viscosity,
        seal_length
      });
    }
  );
});

router.put('/:id', (req: Request, res: Response) => {
  const { name, pressure_diff, seal_wear, piston_diameter, seal_clearance, viscosity, seal_length } = req.body;
  const db = getDb();
  
  const sql = `
    UPDATE hydraulic_params 
    SET name = ?, pressure_diff = ?, seal_wear = ?, piston_diameter = ?, 
        seal_clearance = ?, viscosity = ?, seal_length = ?
    WHERE id = ?
  `;
  
  db.run(
    sql,
    [name, pressure_diff, seal_wear, piston_diameter, seal_clearance, viscosity, seal_length, req.params.id],
    function(this: any, err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: '参数配置未找到' });
        return;
      }
      res.json({ message: '更新成功' });
    }
  );
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  db.run('DELETE FROM hydraulic_params WHERE id = ?', [req.params.id], function(this: any, err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: '参数配置未找到' });
      return;
    }
    res.json({ message: '删除成功' });
  });
});

export default router;
