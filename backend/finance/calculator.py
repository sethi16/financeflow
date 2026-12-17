"""Expense calculator: turns income plus recurring items into a monthly picture.

Everything is converted to a monthly amount, then compared with the 50/30/20 rule
(50% needs, 30% wants, 20% savings).
"""
import math
from decimal import ROUND_HALF_UP, Decimal

TWO = Decimal("0.01")
FACTORS = {
    "weekly": Decimal("52") / Decimal("12"),
    "monthly": Decimal("1"),
    "yearly": Decimal("1") / Decimal("12"),
}
TARGETS = {"needs": 50, "wants": 30, "savings": 20}


def q(value):
    return Decimal(value).quantize(TWO, rounding=ROUND_HALF_UP)


def fl(value):
    return float(q(value))


def to_monthly(amount, frequency):
    return q(amount * FACTORS[frequency])


def pct(part, whole):
    return fl(part / whole * 100) if whole else 0.0


def calculate(income, items, goal_amount=None, existing_savings=Decimal("0")):
    income = q(income)
    totals = {"needs": Decimal("0"), "wants": Decimal("0"), "savings": Decimal("0")}
    rows = []
    for item in items:
        monthly = to_monthly(item["amount"], item["frequency"])
        totals[item["group"]] += monthly
        rows.append({
            "name": item["name"],
            "group": item["group"],
            "frequency": item["frequency"],
            "amount": fl(item["amount"]),
            "monthly_amount": fl(monthly),
        })

    spending = totals["needs"] + totals["wants"]
    remaining = income - spending  # what is left each month (includes planned savings)
    warnings = []

    def block(key, actual):
        target_amount = q(income * Decimal(TARGETS[key]) / 100)
        if not income:
            status = "no_income"
        elif key == "savings":
            status = "deficit" if actual < 0 else ("on_track" if actual >= target_amount else "below")
        else:
            status = "within" if actual <= target_amount else "over"
        return {
            "actual": fl(actual),
            "actual_pct": pct(actual, income),
            "target": fl(target_amount),
            "target_pct": TARGETS[key],
            "status": status,
        }

    rule = {"needs": block("needs", totals["needs"]),
            "wants": block("wants", totals["wants"]),
            "savings": block("savings", remaining)}

    if not income and items:
        warnings.append("Enter your monthly income to see percentages and savings.")
    if remaining < 0:
        warnings.append(f"Planned spending is {fl(-remaining)} higher than your income each month.")
    if income and rule["needs"]["status"] == "over":
        warnings.append("Needs use more than 50% of your income.")
    if income and rule["wants"]["status"] == "over":
        warnings.append("Wants use more than 30% of your income.")

    goal = None
    if goal_amount:
        needed = q(goal_amount) - q(existing_savings)
        if needed <= 0:
            goal = {"amount": fl(goal_amount), "months_needed": 0, "message": "You have already reached this goal."}
        elif remaining > 0:
            months = math.ceil(needed / remaining)
            goal = {"amount": fl(goal_amount), "months_needed": months,
                    "message": f"At {fl(remaining)} saved per month you reach this goal in {months} month(s)."}
        else:
            goal = {"amount": fl(goal_amount), "months_needed": None,
                    "message": "Spend less than you earn to start saving towards this goal."}

    return {
        "monthly_income": fl(income),
        "items": rows,
        "totals": {
            "needs": fl(totals["needs"]),
            "wants": fl(totals["wants"]),
            "planned_savings": fl(totals["savings"]),
            "spending": fl(spending),
            "remaining": fl(remaining),
        },
        "savings_rate": pct(remaining, income),
        "rule_50_30_20": rule,
        "yearly": {"income": fl(income * 12), "spending": fl(spending * 12), "savings": fl(remaining * 12)},
        "goal": goal,
        "warnings": warnings,
    }
