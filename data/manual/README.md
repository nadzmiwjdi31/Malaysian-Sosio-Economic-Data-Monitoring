# Manually verified publications

Add `*.json` files here for statistics published only as PDFs/press releases. Each record must include
`verified_by`, `verified_on`, `citation` and a direct `source.url`, or the ingest step rejects it.

```json
{
  "id": "mof.example",
  "title": "…", "unit": "RM million", "section": "fiscal", "frequency": "annual",
  "measure": "…", "change_basis": "Level", "status": "actual",
  "source": { "name": "Ministry of Finance Malaysia", "url": "https://…direct link to the document…" },
  "source_published": "YYYY-MM-DD",
  "verified_by": "name", "verified_on": "YYYY-MM-DD",
  "citation": "Document title, table/page number",
  "observations": [ { "period": "2024", "value": 0 } ]
}
```
