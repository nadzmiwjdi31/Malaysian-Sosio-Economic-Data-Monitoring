"""CSV / Excel import connector for datasets published only as downloads."""
import csv, os
from common import make_series

def _rows(path, fmt, sheet):
    if fmt == "csv":
        with open(path, newline="", encoding="utf-8-sig") as f:
            yield from csv.DictReader(f)
    elif fmt == "xlsx":
        try:
            import openpyxl
        except ImportError as e:
            raise RuntimeError("pip install openpyxl to import .xlsx files") from e
        ws = openpyxl.load_workbook(path, read_only=True, data_only=True)[sheet] if sheet else openpyxl.load_workbook(path, read_only=True, data_only=True).active
        it = ws.iter_rows(values_only=True)
        head = [str(h) for h in next(it)]
        for r in it:
            yield dict(zip(head, r))
    else:
        raise RuntimeError(f"unsupported format {fmt}")

def fetch(entries, root, log):
    out = []
    for e in entries:
        if e.get("enabled") is False:
            continue
        path = os.path.join(root, e["path"])
        if not os.path.exists(path):
            log(f"SKIP {e['id']}: {e['path']} not found"); continue
        groups = {}
        for r in _rows(path, e["format"], e.get("sheet")):
            v = r.get(e["value_column"])
            try:
                v = float(str(v).replace(",", "")) if v not in (None, "", "-", "n.a.") else None
            except ValueError:
                v = None
            g = str(r[e["group_column"]]).strip() if e.get("group_column") else None
            groups.setdefault(g, []).append({"p": str(r[e["period_column"]]).strip(), "v": v})
        for g, obs in groups.items():
            out.append(make_series(id=e["id"] + (f".{g}" if g else ""), title=e["title"] + (f" — {g}" if g else ""), unit=e["unit"], section=e["section"],
                                   frequency=e["frequency"], measure=e["measure"], change_basis=e["change_basis"],
                                   status=e.get("status", "actual"), source=e["source"],
                                   source_updated=e.get("source_published"), observations=obs,
                                   notes=f"Imported from {e['path']}", extra={"group": g} if g else None))
    return out
