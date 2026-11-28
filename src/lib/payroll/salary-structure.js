export const DEFAULT_SALARY_STRUCTURE = {
  mode: "custom",
  earnings: [
    { label: "Basic Salary", calcType: "percent", value: 50, enabled: true },
    { label: "HRA", calcType: "percent", value: 20, enabled: true },
    { label: "Special Allowance", calcType: "percent", value: 30, enabled: true },
  ],
  deductions: [],
  enablePf: true,
  enablePt: true,
  enableTds: false,
};

export function normalizeSalaryStructure(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_SALARY_STRUCTURE,
      earnings: DEFAULT_SALARY_STRUCTURE.earnings.map((item) => ({ ...item })),
      deductions: [],
    };
  }

  const mode = raw.mode === "simple" ? "simple" : "custom";

  const sanitizeList = (list) =>
    Array.isArray(list)
      ? list
          .filter((item) => item && String(item.label || "").trim())
          .map((item) => ({
            label: String(item.label).trim(),
            calcType: item.calcType === "fixed" ? "fixed" : "percent",
            value: Math.max(0, Number(item.value) || 0),
            enabled: item.enabled !== false,
          }))
      : [];

  const earnings = sanitizeList(raw.earnings);
  const deductions = sanitizeList(raw.deductions);

  return {
    mode,
    earnings:
      earnings.length > 0
        ? earnings
        : DEFAULT_SALARY_STRUCTURE.earnings.map((item) => ({ ...item })),
    deductions,
    enablePf: raw.enablePf !== false,
    enablePt: raw.enablePt !== false,
    enableTds: raw.enableTds === true,
  };
}

export function computePayslipBreakdown(
  monthlySalary,
  rawStructure = null,
  lopDays = 0,
  totalDays = 30
) {
  const S = Math.max(0, Number(monthlySalary) || 0);
  const structure = normalizeSalaryStructure(rawStructure);

  let earningsItems = [];

  if (structure.mode === "simple") {
    earningsItems = [{ label: "Monthly Salary", amount: S }];
  } else {
    const activeEarnings = structure.earnings.filter((item) => item.enabled !== false);
    if (activeEarnings.length === 0) {
      earningsItems = [{ label: "Monthly Salary", amount: S }];
    } else {
      earningsItems = activeEarnings.map((item) => ({
        label: item.label,
        amount:
          item.calcType === "fixed"
            ? Math.round(item.value)
            : Math.round((S * item.value) / 100),
      }));

      // If all active earnings are percentage-based and sum to 100%, eliminate 1-rupee rounding drift
      const allPercent = activeEarnings.every((item) => item.calcType === "percent");
      const totalPct = activeEarnings.reduce((sum, item) => sum + item.value, 0);
      if (allPercent && Math.abs(totalPct - 100) < 0.01 && earningsItems.length > 0) {
        const sumSoFar = earningsItems
          .slice(0, -1)
          .reduce((sum, item) => sum + item.amount, 0);
        earningsItems[earningsItems.length - 1].amount = Math.max(0, S - sumSoFar);
      }
    }
  }

  const grossEarnings = earningsItems.reduce((sum, item) => sum + item.amount, 0);
  const basicRow = earningsItems.find((item) => /basic/i.test(item.label));
  const basicForPf = basicRow ? basicRow.amount : Math.round(S * 0.5);

  const deductionItems = [];
  const pf = structure.enablePf && S >= 15000 ? Math.min(1800, Math.round(basicForPf * 0.12)) : 0;
  const pt = structure.enablePt && S > 10000 ? 200 : 0;
  const tds = 0;

  if (structure.enablePf) {
    deductionItems.push({ label: "Provident Fund (PF)", amount: pf });
  }
  if (structure.enablePt) {
    deductionItems.push({ label: "Professional Tax (PT)", amount: pt });
  }
  if (structure.enableTds) {
    deductionItems.push({ label: "TDS / Income Tax", amount: tds });
  }

  for (const item of structure.deductions) {
    if (item.enabled === false) continue;
    const amount =
      item.calcType === "fixed"
        ? Math.round(item.value)
        : Math.round((S * item.value) / 100);
    if (amount > 0) {
      deductionItems.push({ label: item.label, amount });
    }
  }

  const lopAmount =
    lopDays > 0 && totalDays > 0 ? Math.round((S / totalDays) * lopDays) : 0;
  if (lopAmount > 0) {
    deductionItems.push({
      label: `Loss of Pay (${lopDays}d)`,
      amount: lopAmount,
      isLop: true,
    });
  }

  const totalDeductions = deductionItems.reduce((sum, item) => sum + item.amount, 0);
  const netSalary = Math.max(0, grossEarnings - totalDeductions);

  const hraRow = earningsItems.find((item) => /\bhra\b/i.test(item.label));
  const specialRow = earningsItems.find((item) => /special/i.test(item.label));

  return {
    earningsItems,
    deductionItems,
    basicSalary: basicRow?.amount ?? (structure.mode === "simple" ? S : 0),
    hra: hraRow?.amount ?? 0,
    specialAllowance: specialRow?.amount ?? 0,
    grossEarnings,
    pf,
    pt,
    tds,
    lopAmount,
    totalDeductions,
    netSalary,
  };
}
