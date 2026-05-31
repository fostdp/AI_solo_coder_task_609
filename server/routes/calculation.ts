import { Router, Request, Response } from 'express';

const router = Router();

const SEAL_COMPLIANCE = 5e-11;
const SEAL_PRELOAD = 0.0005;
const WEAR_COEFFICIENT = 0.015;

interface CalculationParams {
  pressureDiff: number;
  sealWear: number;
  pistonDiameter?: number;
  sealClearance?: number;
  viscosity?: number;
  sealLength?: number;
}

interface CalculationResult {
  leakageRate: number;
  frictionForce: number;
  effectiveClearance: number;
  reynoldsNumber: number;
  pressureDistribution: number[];
  velocityProfile: number[];
  gapDistribution?: number[];
  deformation?: number;
  iterations?: number;
  converged?: boolean;
}

router.post('/', (req: Request, res: Response) => {
  try {
    const {
      pressureDiff,
      sealWear,
      pistonDiameter = 100,
      sealClearance = 0.02,
      viscosity = 0.03,
      sealLength = 20
    }: CalculationParams = req.body;

    const result = calculateLeakage({
      pressureDiff,
      sealWear,
      pistonDiameter,
      sealClearance,
      viscosity,
      sealLength
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

function calculateLeakage(params: CalculationParams): CalculationResult {
  const {
    pressureDiff,
    sealWear,
    pistonDiameter = 100,
    sealClearance = 0.02,
    viscosity = 0.03,
    sealLength = 20
  } = params;

  const d = pistonDiameter / 1000;
  const L = sealLength / 1000;
  const deltaP = pressureDiff * 1e6;
  const mu = viscosity;
  const circumference = Math.PI * d;
  const nominalGap = sealClearance * 0.5;

  const wearDepth = sealWear * WEAR_COEFFICIENT;
  const initialGap = nominalGap + wearDepth;

  const avgPressure = deltaP / 2;
  const elasticDeformation = SEAL_COMPLIANCE * avgPressure;
  const effectiveGap = Math.max(0.0001, initialGap - elasticDeformation + SEAL_PRELOAD);

  const h_m = effectiveGap / 1000;
  const leakageRate = (circumference * Math.pow(h_m, 3) * deltaP) / (12 * mu * L);

  const contactPressure = deltaP * 0.4;
  const contactArea = circumference * L * Math.max(0.15, 1 - sealWear * 0.5);
  const frictionCoeff = 0.05 + sealWear * 0.08;
  const frictionForce = frictionCoeff * contactPressure * contactArea;

  const averageVelocity = leakageRate / (circumference * h_m);
  const hydraulicDiameter = 2 * h_m;
  const reynoldsNumber = (900 * Math.abs(averageVelocity) * hydraulicDiameter) / mu;

  const steps = 20;
  const pressureDistribution: number[] = [];
  const velocityProfile: number[] = [];
  const gapDistribution: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * L;
    pressureDistribution.push(deltaP * (1 - x / L) / 1e6);
  }

  for (let i = 0; i <= steps; i++) {
    const y = (i / steps - 0.5) * 2 * h_m;
    const vel = (deltaP / (2 * mu * L)) * (Math.pow(h_m, 2) / 4 - Math.pow(y, 2));
    velocityProfile.push(vel);
  }

  for (let i = 0; i <= steps; i++) {
    const x_norm = i / steps;
    const localPressure = deltaP * (1 - x_norm);
    const localDeformation = SEAL_COMPLIANCE * localPressure;
    const localGap = Math.max(0.0001, initialGap - localDeformation + SEAL_PRELOAD);
    gapDistribution.push(localGap);
  }

  return {
    leakageRate: leakageRate * 1e6,
    frictionForce: Math.max(frictionForce, 1),
    effectiveClearance: effectiveGap,
    reynoldsNumber,
    pressureDistribution,
    velocityProfile,
    gapDistribution,
    deformation: elasticDeformation,
    iterations: 1,
    converged: true
  };
}

export default router;
