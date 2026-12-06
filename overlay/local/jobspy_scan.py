"""Parser local para career-ops: busca en LinkedIn e Indeed vía python-jobspy (sin login).
Imprime {"jobs": [...]} en stdout (contrato jobs-json-v1). Logs a stderr.
Uso: python local/jobspy_scan.py --sites linkedin,indeed --location "Chile" --country Chile \
       --hours 48 --results 25 --terms "analista de operaciones|business analyst"
"""
import argparse, json, sys, time

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sites", default="linkedin,indeed")
    ap.add_argument("--terms", required=True, help="términos separados por |")
    ap.add_argument("--location", default="Chile")
    ap.add_argument("--country", default="Chile", help="país para Indeed/Glassdoor")
    ap.add_argument("--hours", type=int, default=48)
    ap.add_argument("--results", type=int, default=25)
    ap.add_argument("--pause", type=float, default=2.0, help="segundos entre búsquedas (evita bloqueo)")
    a = ap.parse_args()
    try:
        from jobspy import scrape_jobs
    except ImportError:
        print("jobspy no instalado en el venv (local/.venv)", file=sys.stderr)
        print(json.dumps({"jobs": []}))
        return
    seen, jobs = set(), []
    for site in [s.strip() for s in a.sites.split(",") if s.strip()]:
        for term in [t.strip() for t in a.terms.split("|") if t.strip()]:
            try:
                df = scrape_jobs(site_name=[site], search_term=term, location=a.location,
                                 country_indeed=a.country, results_wanted=a.results,
                                 hours_old=a.hours, verbose=0)
            except Exception as e:  # un sitio caído no detiene el resto
                print(f"[{site}] '{term}': {e!r}"[:300], file=sys.stderr)
                continue
            n = 0
            for r in df.to_dict("records"):
                url = r.get("job_url_direct") if site != "linkedin" and isinstance(r.get("job_url_direct"), str) else r.get("job_url")
                if not isinstance(url, str) or url in seen:
                    continue
                seen.add(url); n += 1
                posted = r.get("date_posted")
                jobs.append({
                    "title": str(r.get("title") or "").strip(),
                    "url": url,
                    "company": str(r.get("company") or "").strip() or None,
                    "location": str(r.get("location") or "").strip(),
                    "postedAt": str(posted) if posted is not None and str(posted) not in ("NaT", "nan", "None") else None,
                    "source": f"jobspy:{site}",
                })
            print(f"[{site}] '{term}': {n} nuevas", file=sys.stderr)
            time.sleep(a.pause)
    print(json.dumps({"jobs": [j for j in jobs if j["title"]]}))  # ASCII con escapes \u: inmune a la página de códigos

if __name__ == "__main__":
    main()
