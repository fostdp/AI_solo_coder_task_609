import axios from 'axios';
import { calculateLeakage } from '../src/utils/calculation';
import { SimulationParams } from '../src/App';

interface TestResult {
  name: string;
  passed: boolean;
  assertion: string;
  expected: string;
  actual: string;
  error?: string;
}

interface TestSuite {
  name: string;
  results: TestResult[];
  passCount: number;
  failCount: number;
}

const API_BASE = 'http://localhost:3002/api';

async function testPressureLeakageLinearity(): Promise<TestSuite> {
  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║ 测试1: 压差从5到30MPa变化时泄漏量线性关系验证                    ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  const results: TestResult[] = [];
  const pressures = [5, 10, 15, 20, 25, 30];
  const baseParams: SimulationParams = {
    pressureDiff: 5,
    sealWear: 0.2,
    pistonDiameter: 100,
    sealClearance: 0.02,
    viscosity: 0.03,
    sealLength: 20
  };

  const leakageData: { pressure: number; leakage: number }[] = [];
  
  for (const pressure of pressures) {
    const params = { ...baseParams, pressureDiff: pressure };
    const result = calculateLeakage(params);
    leakageData.push({ pressure, leakage: result.leakageRate });
    console.log(`  压差 ${pressure} MPa → 泄漏率 ${result.leakageRate.toFixed(6)} mL/min`);
  }

  console.log('\n  --- 线性回归分析 ---');
  const n = pressures.length;
  const sumX = leakageData.reduce((s, d) => s + d.pressure, 0);
  const sumY = leakageData.reduce((s, d) => s + d.leakage, 0);
  const sumXY = leakageData.reduce((s, d) => s + d.pressure * d.leakage, 0);
  const sumX2 = leakageData.reduce((s, d) => s + d.pressure * d.pressure, 0);
  const sumY2 = leakageData.reduce((s, d) => s + d.leakage * d.leakage, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const r = (n * sumXY - sumX * sumY) / 
    Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  const r2 = r * r;

  console.log(`  斜率 (k) = ${slope.toFixed(8)} mL/(min·MPa)`);
  console.log(`  截距 (b) = ${intercept.toFixed(8)} mL/min`);
  console.log(`  相关系数 R = ${r.toFixed(6)}`);
  console.log(`  决定系数 R² = ${r2.toFixed(6)}`);

  results.push({
    name: '泄漏量与压差正相关',
    passed: slope > 0,
    assertion: '斜率 > 0',
    expected: '斜率 > 0',
    actual: `斜率 = ${slope.toFixed(8)}`,
    error: slope <= 0 ? '泄漏量应随压差增大而增加' : undefined
  });

  const tolerance = 0.05;
  const expectedLeakage5 = calculateLeakage({ ...baseParams, pressureDiff: 5 }).leakageRate;
  const expectedLeakage30 = calculateLeakage({ ...baseParams, pressureDiff: 30 }).leakageRate;
  const ratioActual = expectedLeakage30 / expectedLeakage5;
  const ratioExpected = 30 / 5;

  results.push({
    name: '30MPa泄漏量约为5MPa的6倍',
    passed: Math.abs(ratioActual - ratioExpected) / ratioExpected < tolerance,
    assertion: `|${ratioActual.toFixed(4)} - ${ratioExpected}| / ${ratioExpected} < ${tolerance}`,
    expected: `比例 ≈ ${ratioExpected}`,
    actual: `实际比例 = ${ratioActual.toFixed(4)}`,
    error: Math.abs(ratioActual - ratioExpected) / ratioExpected >= tolerance 
      ? `比例偏差超过${tolerance * 100}%允许范围` : undefined
  });

  results.push({
    name: '线性相关系数R² > 0.999',
    passed: r2 > 0.999,
    assertion: 'R² > 0.999',
    expected: 'R² > 0.999',
    actual: `R² = ${r2.toFixed(6)}`,
    error: r2 <= 0.999 ? '线性度不足，可能存在非线性因素' : undefined
  });

  for (let i = 1; i < pressures.length; i++) {
    const paramsLow = { ...baseParams, pressureDiff: pressures[i - 1] };
    const paramsHigh = { ...baseParams, pressureDiff: pressures[i] };
    const leakLow = calculateLeakage(paramsLow).leakageRate;
    const leakHigh = calculateLeakage(paramsHigh).leakageRate;

    results.push({
      name: `压差递增 ${pressures[i - 1]}→${pressures[i]} MPa 泄漏量单调递增`,
      passed: leakHigh > leakLow,
      assertion: `${leakHigh.toFixed(6)} > ${leakLow.toFixed(6)}`,
      expected: '泄漏量随压差递增',
      actual: `${leakHigh.toFixed(6)} > ${leakLow.toFixed(6)} = ${leakHigh > leakLow}`,
      error: leakHigh <= leakLow ? '泄漏量未随压差增大而增加' : undefined
    });
  }

  return {
    name: '测试1: 压差-泄漏量线性关系',
    results,
    passCount: results.filter(r => r.passed).length,
    failCount: results.filter(r => !r.passed).length
  };
}

async function testWearLeakageExponential(): Promise<TestSuite> {
  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║ 测试2: 磨损深度从0到0.5mm变化时泄漏量指数增长验证                ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  const results: TestResult[] = [];
  const wearLevels = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
  const baseParams: SimulationParams = {
    pressureDiff: 10,
    sealWear: 0,
    pistonDiameter: 100,
    sealClearance: 0.02,
    viscosity: 0.03,
    sealLength: 20
  };

  const leakageData: { wear: number; wearMM: number; leakage: number }[] = [];
  
  for (const wear of wearLevels) {
    const wearMM = wear * 0.5;
    const params = { ...baseParams, sealWear: wear };
    const result = calculateLeakage(params);
    leakageData.push({ wear, wearMM, leakage: result.leakageRate });
    console.log(`  磨损 ${(wear * 100).toFixed(0)}% (${wearMM.toFixed(3)}mm) → 泄漏率 ${result.leakageRate.toFixed(6)} mL/min`);
  }

  console.log('\n  --- 指数增长分析 ---');
  const leak0 = leakageData[0].leakage;
  const leak05 = leakageData[leakageData.length - 1].leakage;
  const growthRatio = leak05 / leak0;

  console.log(`  0mm磨损泄漏率: ${leak0.toFixed(8)} mL/min`);
  console.log(`  0.5mm磨损泄漏率: ${leak05.toFixed(6)} mL/min`);
  console.log(`  增长倍数: ${growthRatio.toFixed(2)}x`);

  const logLeakage = leakageData.map(d => Math.log(d.leakage));
  const wearValues = leakageData.map(d => d.wearMM);

  const n = wearValues.length;
  const sumX = wearValues.reduce((s, d) => s + d, 0);
  const sumY = logLeakage.reduce((s, d) => s + d, 0);
  const sumXY = wearValues.reduce((s, d, i) => s + d * logLeakage[i], 0);
  const sumX2 = wearValues.reduce((s, d) => s + d * d, 0);
  const sumY2 = logLeakage.reduce((s, d) => s + d * d, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const r = (n * sumXY - sumX * sumY) /
    Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  const r2 = r * r;

  console.log(`  指数系数 (α) = ${slope.toFixed(4)} /mm`);
  console.log(`  ln(Q0) = ${intercept.toFixed(6)}`);
  console.log(`  对数相关系数 R² = ${r2.toFixed(6)}`);

  results.push({
    name: '磨损增加泄漏量单调递增',
    passed: leak05 > leak0,
    assertion: `${leak05.toFixed(6)} > ${leak0.toFixed(8)}`,
    expected: '0.5mm磨损泄漏率 > 0mm磨损泄漏率',
    actual: `${leak05.toFixed(6)} > ${leak0.toFixed(8)} = ${leak05 > leak0}`,
    error: leak05 <= leak0 ? '泄漏量未随磨损增加而增大' : undefined
  });

  results.push({
    name: '0.5mm磨损时泄漏量增长>10倍',
    passed: growthRatio > 10,
    assertion: `增长倍数 > 10`,
    expected: '增长倍数 > 10',
    actual: `实际增长 = ${growthRatio.toFixed(2)}x`,
    error: growthRatio <= 10 ? '磨损导致的泄漏增长不足，可能磨损模型偏保守' : undefined
  });

  results.push({
    name: '半对数空间线性度R² > 0.95',
    passed: r2 > 0.95,
    assertion: 'R² > 0.95 (对数空间)',
    expected: 'R² > 0.95',
    actual: `R² = ${r2.toFixed(6)}`,
    error: r2 <= 0.95 ? '指数拟合度不足，磨损-泄漏关系可能偏离指数规律' : undefined
  });

  for (let i = 0; i < wearLevels.length - 1; i++) {
    const leakCurrent = leakageData[i].leakage;
    const leakNext = leakageData[i + 1].leakage;
    const incrementalRatio = leakNext / leakCurrent;

    results.push({
      name: `磨损 ${wearLevels[i].toFixed(1)}→${wearLevels[i + 1].toFixed(1)} 增长倍数 > 1.5`,
      passed: incrementalRatio > 1.5,
      assertion: `${incrementalRatio.toFixed(3)} > 1.5`,
      expected: '每级磨损增长 > 1.5x',
      actual: `实际增长 = ${incrementalRatio.toFixed(3)}x`,
      error: incrementalRatio <= 1.5 ? '该磨损阶段泄漏增长过慢' : undefined
    });
  }

  const predictedLeakage = leakageData.map(d => {
    const pred = Math.exp(intercept + slope * d.wearMM);
    const error = Math.abs(pred - d.leakage) / d.leakage;
    return { ...d, predicted: pred, error };
  });

  const maxError = Math.max(...predictedLeakage.map(d => d.error));
  results.push({
    name: '指数模型预测误差 < 10%',
    passed: maxError < 0.1,
    assertion: '最大相对误差 < 10%',
    expected: '误差 < 10%',
    actual: `最大误差 = ${(maxError * 100).toFixed(2)}%`,
    error: maxError >= 0.1 ? '指数模型拟合误差过大' : undefined
  });

  return {
    name: '测试2: 磨损-泄漏量指数增长关系',
    results,
    passCount: results.filter(r => r.passed).length,
    failCount: results.filter(r => !r.passed).length
  };
}

async function testBackendDataStructure(): Promise<TestSuite> {
  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║ 测试3: 后端泄漏数据结构完整性验证                                ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  const results: TestResult[] = [];

  try {
    const calcParams = {
      pressureDiff: 15,
      sealWear: 0.3,
      pistonDiameter: 100,
      sealClearance: 0.02,
      viscosity: 0.03,
      sealLength: 20
    };

    console.log('  --- 测试后端计算API ---');
    const calcResponse = await axios.post(`${API_BASE}/calculate`, calcParams, {
      timeout: 5000
    });
    const calcData = calcResponse.data;

    console.log(`  计算API响应状态: ${calcResponse.status}`);
    console.log(`  响应字段: ${Object.keys(calcData).join(', ')}`);

    const requiredCalcFields = ['leakageRate', 'frictionForce', 'effectiveClearance', 'reynoldsNumber'];
    for (const field of requiredCalcFields) {
      const hasField = Object.prototype.hasOwnProperty.call(calcData, field);
      const isNumber = typeof calcData[field] === 'number' && !isNaN(calcData[field]);
      
      results.push({
        name: `计算API包含字段 ${field} 且为有效数值`,
        passed: hasField && isNumber,
        assertion: `data.${field} 存在且为数值`,
        expected: `字段存在且为有效数值`,
        actual: hasField ? `值 = ${calcData[field]} (${typeof calcData[field]})` : '字段不存在',
        error: !hasField ? `缺少必需字段 ${field}` : 
               !isNumber ? `字段 ${field} 不是有效数值` : undefined
      });
    }

    results.push({
      name: '泄漏率为正数',
      passed: calcData.leakageRate > 0,
      assertion: 'leakageRate > 0',
      expected: '泄漏率 > 0',
      actual: `leakageRate = ${calcData.leakageRate}`,
      error: calcData.leakageRate <= 0 ? '泄漏率应为正数' : undefined
    });

    results.push({
      name: '摩擦力为正数',
      passed: calcData.frictionForce > 0,
      assertion: 'frictionForce > 0',
      expected: '摩擦力 > 0',
      actual: `frictionForce = ${calcData.frictionForce}`,
      error: calcData.frictionForce <= 0 ? '摩擦力应为正数' : undefined
    });

    if (calcData.pressureDistribution) {
      results.push({
        name: '压力分布为数组且长度>0',
        passed: Array.isArray(calcData.pressureDistribution) && calcData.pressureDistribution.length > 0,
        assertion: 'pressureDistribution 为非空数组',
        expected: '数组长度 > 0',
        actual: `长度 = ${calcData.pressureDistribution?.length || 'undefined'}`,
        error: !Array.isArray(calcData.pressureDistribution) ? '压力分布不是数组' :
               calcData.pressureDistribution.length === 0 ? '压力分布数组为空' : undefined
      });
    }

    console.log('\n  --- 测试后端快照API ---');
    
    const snapshotData = {
      pressure_diff: 15,
      seal_wear: 0.3,
      leakage_rate: calcData.leakageRate,
      friction_force: calcData.frictionForce,
      temperature: 40,
      notes: '自动测试快照 ' + new Date().toISOString()
    };

    const saveResponse = await axios.post(`${API_BASE}/snapshots`, snapshotData, {
      timeout: 5000
    });
    console.log(`  保存快照响应: ${saveResponse.status}, ID = ${saveResponse.data.id}`);

    results.push({
      name: '快照保存API返回正确ID',
      passed: typeof saveResponse.data.id === 'number' && saveResponse.data.id > 0,
      assertion: '返回有效快照ID',
      expected: 'ID > 0',
      actual: `ID = ${saveResponse.data.id}`,
      error: typeof saveResponse.data.id !== 'number' || saveResponse.data.id <= 0 
        ? '快照保存失败或返回无效ID' : undefined
    });

    const savedId = saveResponse.data.id;

    const listResponse = await axios.get(`${API_BASE}/snapshots`, { timeout: 5000 });
    const snapshots = listResponse.data;
    
    console.log(`  获取快照列表: ${snapshots.length} 条记录`);

    results.push({
      name: '快照列表API返回数组',
      passed: Array.isArray(snapshots),
      assertion: '响应为数组',
      expected: '数组',
      actual: `类型 = ${typeof snapshots}, 长度 = ${snapshots?.length || 'N/A'}`,
      error: !Array.isArray(snapshots) ? '快照列表不是数组格式' : undefined
    });

    if (Array.isArray(snapshots) && snapshots.length > 0) {
      const latestSnapshot = snapshots[0];
      const requiredSnapshotFields = [
        { field: 'leakage_rate', type: 'number' },
        { field: 'friction_force', type: 'number' },
        { field: 'pressure_diff', type: 'number' },
        { field: 'seal_wear', type: 'number' },
        { field: 'created_at', type: 'string' }
      ];

      for (const { field, type } of requiredSnapshotFields) {
        const hasField = Object.prototype.hasOwnProperty.call(latestSnapshot, field);
        const correctType = typeof latestSnapshot[field] === type;
        
        results.push({
          name: `快照记录包含 ${field} (${type})`,
          passed: hasField && correctType,
          assertion: `snapshot.${field} 为 ${type} 类型`,
          expected: `类型 = ${type}`,
          actual: hasField ? `类型 = ${typeof latestSnapshot[field]}, 值 = ${latestSnapshot[field]}` : '字段不存在',
          error: !hasField ? `缺少字段 ${field}` : 
                 !correctType ? `字段 ${field} 类型错误，期望${type}，实际${typeof latestSnapshot[field]}` : undefined
        });
      }

      if (latestSnapshot.leakage_rate !== undefined && latestSnapshot.friction_force !== undefined) {
        const leakageValid = typeof latestSnapshot.leakage_rate === 'number' && 
                            latestSnapshot.leakage_rate > 0 && 
                            !isNaN(latestSnapshot.leakage_rate);
        const frictionValid = typeof latestSnapshot.friction_force === 'number' && 
                             latestSnapshot.friction_force > 0 && 
                             !isNaN(latestSnapshot.friction_force);

        results.push({
          name: '最新快照泄漏率为有效正数',
          passed: leakageValid,
          assertion: 'leakage_rate > 0 且有效',
          expected: '泄漏率 > 0',
          actual: `leakage_rate = ${latestSnapshot.leakage_rate}`,
          error: !leakageValid ? '快照中泄漏率数据无效' : undefined
        });

        results.push({
          name: '最新快照摩擦力为有效正数',
          passed: frictionValid,
          assertion: 'friction_force > 0 且有效',
          expected: '摩擦力 > 0',
          actual: `friction_force = ${latestSnapshot.friction_force}`,
          error: !frictionValid ? '快照中摩擦力数据无效' : undefined
        });

        results.push({
          name: '快照数据可提取用于泄漏评估',
          passed: leakageValid && frictionValid && latestSnapshot.created_at,
          assertion: '泄漏率、摩擦力、时间戳完整',
          expected: '三元组完整可用',
          actual: `泄漏率=${latestSnapshot.leakage_rate?.toFixed(4)}, 摩擦力=${latestSnapshot.friction_force?.toFixed(1)}, 时间=${latestSnapshot.created_at}`,
          error: !(leakageValid && frictionValid && latestSnapshot.created_at) 
            ? '数据不完整，无法进行泄漏评估' : undefined
        });
      }
    }

    try {
      await axios.delete(`${API_BASE}/snapshots/${savedId}`, { timeout: 5000 });
      console.log(`  清理测试快照 ID=${savedId}`);
    } catch (e) {
      console.log(`  清理快照失败: ${(e as Error).message}`);
    }

  } catch (error) {
    console.error('  API请求失败:', (error as Error).message);
    
    results.push({
      name: '后端API可访问',
      passed: false,
      assertion: 'API响应状态码 200',
      expected: '连接成功',
      actual: `错误: ${(error as Error).message}`,
      error: '请确保后端服务器运行在 http://localhost:3002'
    });
  }

  return {
    name: '测试3: 后端数据结构完整性',
    results,
    passCount: results.filter(r => r.passed).length,
    failCount: results.filter(r => !r.passed).length
  };
}

async function runAllTests() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║            液压缸内泄漏模拟 - 自动化测试套件                     ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log(`  测试时间: ${new Date().toLocaleString('zh-CN')}`);

  const testSuites: TestSuite[] = [];

  testSuites.push(await testPressureLeakageLinearity());
  testSuites.push(await testWearLeakageExponential());
  testSuites.push(await testBackendDataStructure());

  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║                        测试结果汇总                              ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  let totalPass = 0;
  let totalFail = 0;

  for (const suite of testSuites) {
    console.log(`\n  ${suite.name}`);
    console.log(`  ──────────────────────────────────────────────────────────────`);
    
    for (const result of suite.results) {
      const statusIcon = result.passed ? '✓' : '✗';
      const statusColor = result.passed ? '\x1b[32m' : '\x1b[31m';
      const resetColor = '\x1b[0m';
      
      console.log(`  ${statusColor}${statusIcon}${resetColor} ${result.name}`);
      
      if (!result.passed) {
        console.log(`     断言: ${result.assertion}`);
        console.log(`     期望: ${result.expected}`);
        console.log(`     实际: ${result.actual}`);
        if (result.error) {
          console.log(`     错误: ${result.error}`);
        }
      }
    }
    
    console.log(`\n  结果: ${suite.passCount} 通过, ${suite.failCount} 失败`);
    totalPass += suite.passCount;
    totalFail += suite.failCount;
  }

  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log(`║  总计: ${totalPass} 通过, ${totalFail} 失败, 共 ${totalPass + totalFail} 项断言`);
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  if (totalFail > 0) {
    console.log('\n  失败用例明细:');
    console.log('  ──────────────────────────────────────────────────────────────');
    
    for (const suite of testSuites) {
      const failed = suite.results.filter(r => !r.passed);
      if (failed.length > 0) {
        console.log(`\n  [${suite.name}]`);
        for (const [idx, result] of failed.entries()) {
          console.log(`\n  ${idx + 1}. ${result.name}`);
          console.log(`     断言: ${result.assertion}`);
          console.log(`     期望: ${result.expected}`);
          console.log(`     实际: ${result.actual}`);
          if (result.error) {
            console.log(`     分析: ${result.error}`);
          }
        }
      }
    }
    console.log('');
    process.exit(1);
  } else {
    console.log('  ✓ 所有测试通过!\n');
    process.exit(0);
  }
}

runAllTests().catch(err => {
  console.error('测试执行出错:', err);
  process.exit(1);
});
