"""Compare the planner to an independent rational interval enumeration. Python + Node."""
from fractions import Fraction as F
from math import ceil
from pathlib import Path
import json, random, subprocess


def reference(length, lo, hi):
    # In a band with exactly k repeats, (k-1)*r < length <= k*r.
    # Maximize the total over the band, including its limiting value.
    possible = []
    for k in range(1, ceil(F(length, lo)) + 1):
        left = max(lo, F(length, k))
        if left > hi or (k - 1) * left >= length:
            continue
        right = min(hi, F(length, k - 1)) if k > 1 else hi
        possible.append(length + k * right)
    return ceil(max(possible))


def main():
    rng = random.Random(315)
    cases = [(16000,3190,3210),(16000,3200,3210),(16000,3200,3200),
             (300000,99990,100000),(1,1,11),(9999,3333,3353)]
    for length in range(1, 101):
        for lo in range(1, 31):
            cases.append((length, lo, lo+20))
    for _ in range(2000):
        value = rng.randint(100, 100000)
        cases.append((rng.randint(1,300000), value-10, min(100000,value+10)))
    command = """const {rollBound}=require('./cut-math.js');
const cases=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(cases.map(c=>rollBound(...c))));"""
    actual = json.loads(subprocess.check_output(['node','-e',command],
                        cwd=Path(__file__).resolve().parent, input=json.dumps(cases).encode()))
    expected = [reference(*case) for case in cases]
    if actual != expected or actual[:3] != [35200,32050,32000]:
        raise ValueError("Repeat range mismatch")
    print(len(expected), "intervals agree. 31.90–32.10 cm needs 352 cm for full coverage.")


if __name__ == '__main__':
    main()
