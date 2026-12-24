"""OR-Tools offline, synthetic fixtures only. Eligibility is a hard gate, not AI inferred."""
from itertools import combinations
from pathlib import Path
from ortools.sat.python import cp_model
import json

def solve(users,slots):
    candidates=[]
    for slot in slots:
        if not slot["verified"]: continue
        eligible=[u for u in users if slot["id"] in u["available"] and u["budget"]>=slot["price"] and (not u["left"] or slot["left"])]
        for group in combinations(eligible,4):
            ids=tuple(u["id"] for u in group)
            if any(set(u.get("block",[]))&set(ids) for u in group):continue
            candidates.append((slot["id"],ids))
    model=cp_model.CpModel()
    xs=[model.new_bool_var(f"candidate_{i}") for i in range(len(candidates))]
    for u in users:model.add(sum(x for x,c in zip(xs,candidates) if u["id"] in c[1])<=1)
    for slot in slots:model.add(sum(x for x,c in zip(xs,candidates) if c[0]==slot["id"])<=1)
    model.maximize(sum(xs))
    solver=cp_model.CpSolver();solver.parameters.num_search_workers=1
    status=solver.solve(model)
    return [dict(slot=c[0],players=list(c[1])) for x,c in zip(xs,candidates) if solver.value(x)] if status in [cp_model.OPTIMAL,cp_model.FEASIBLE] else []
def u(i,available,budget=200,left=False,block=None):return dict(id=f"U{i}",available=available,budget=budget,left=left,block=block or [])
def slot(id,price=100,left=True,verified=True):return dict(id=id,price=price,left=left,verified=verified)
# Local API bridge: explicit intent and verified-resource fixtures.
if __name__ == "__main__" and "--stdin-json" in __import__('sys').argv:
    payload=json.load(__import__('sys').stdin)
    print(json.dumps(solve(payload["users"],payload["slots"]),ensure_ascii=False))
    raise SystemExit(0)
cases=[
 ("8人两档完整分组",[u(i,["A","B"] if i<5 else ["A"]) for i in range(1,9)],[slot("A"),slot("B")],2),
 ("预算超出不强配",[u(i,["A"],budget=50 if i==4 else 200) for i in range(1,5)],[slot("A")],0),
 ("左手设备不符不强配",[u(i,["A"],left=i==4) for i in range(1,5)],[slot("A",left=False)],0),
 ("场馆未核实不出售",[u(i,["A"]) for i in range(1,5)],[slot("A",verified=False)],0),
 ("明确互斥不强配",[u(1,["A"],block=["U2"]),* [u(i,["A"]) for i in range(2,5)]],[slot("A")],0)]
results=[]
for name,users,slots,expected in cases:
    groups=solve(users,slots)
    assert len(groups)==expected,(name,groups)
    assert len(set(p for g in groups for p in g["players"]))==4*len(groups)
    results.append(dict(name=name,groups=groups,expected=expected,pass_=True))
    print("PASS",name,groups)
Path("../dist/engineering/solver-results.js").write_text("window.WegoSolver="+json.dumps(results,ensure_ascii=False)+";\n")
