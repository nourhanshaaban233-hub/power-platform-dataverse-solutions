"""Answers like the Dataverse Web API, on this computer only. It knows just the calls the toolkit makes."""
import json
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

LOGICAL, SHOWN = "@Microsoft.Dynamics.CRM.lookuplogicalname", "@OData.Community.Display.V1.FormattedValue"


class Refused(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


class Sandbox:
    """busy_every: every so many requests, answer 'too busy' once, as the real service does."""

    def __init__(self, world, busy_every=0):
        self.world, self.busy_every, self.calls, self.writes = world, busy_every, 0, 0
        self.lock = threading.RLock()
        box = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, *_):
                pass

            def _any(self):
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode()
                box.calls += 1
                if box.busy_every and box.calls % box.busy_every == 0:
                    return self._send(429, {"error": {"message": "Too many requests"}}, {"Retry-After": "0.05"})
                _, env, _, _, _, path = (urlsplit(self.path).path.split("/", 5) + [""] * 6)[:6]
                if path == "$batch":
                    return self._batch(env.title(), body)
                try:
                    status, answer = box.handle(env.title(), self.command, unquote(path), parse_qs(urlsplit(self.path).query),
                                                json.loads(body) if body else None, self.headers.get("Prefer") or "", self._base(env))
                except Refused as e:
                    status, answer = e.status, {"error": {"message": str(e)}}
                self._send(status, answer)
            do_GET = do_POST = do_PATCH = do_DELETE = _any

            def _base(self, env):
                return "http://%s/%s/api/data/v9.2/" % (self.headers["Host"], env)

            def _batch(self, env, body):
                out = []
                for part in re.split(r"--batch_\w+(?:--)?\r\n", body):
                    ask = re.search(r"(\w+) \S*?/api/data/v9\.2/(\S+) HTTP/1\.1\r\n.*?\r\n\r\n(.*)", part, re.S)
                    if ask:
                        try:
                            status, answer = box.handle(env, ask[1], ask[2], {}, json.loads(ask[3]), "", "")
                        except Refused as e:
                            status, answer = e.status, {"error": {"message": str(e)}}
                        out.append("--answer\r\nContent-Type: application/http\r\n\r\nHTTP/1.1 %d x\r\n\r\n%s\r\n" % (status, json.dumps(answer) if answer else ""))
                self._send(200, "".join(out) + "--answer--\r\n", {"Content-Type": "multipart/mixed; boundary=answer"})

            def _send(self, status, answer, headers=None):
                data = (answer if isinstance(answer, str) else json.dumps(answer) if answer else "").encode()
                self.send_response(status)
                for k, v in {"Content-Type": "application/json", "Content-Length": str(len(data)), **(headers or {})}.items():
                    self.send_header(k, v)
                self.end_headers()
                self.wfile.write(data)
        self.http = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = "http://127.0.0.1:%d" % self.http.server_port
        threading.Thread(target=self.http.serve_forever, daemon=True).start()

    def close(self):
        self.http.shutdown()
        self.http.server_close()

    # what each request does -------------------------------------------------
    def handle(self, env, method, path, query, body, prefer, base):
        with self.lock:
            tables, data = self.world[env]["tables"], self.world[env]["rows"]
            about = re.match(r"EntityDefinitions\(LogicalName='(\w+)'\)/?(\w*)$", path)
            if about:
                return self._definition(tables, about[1], about[2], method, body)
            ask = re.match(r"(\w+)(?:\(([\w-]+)\))?$", path)
            table = next((t for t, d in tables.items() if ask and d["set"] == ask[1]), None)
            if not table:
                raise Refused(404, "Resource not found: " + path)
            rows, row_id = data[table], ask[2]
            if method == "GET" and not row_id:
                return 200, self._page(env, table, query, prefer, base)
            if method == "GET" and row_id in rows:
                return 200, self._shown(env, table, rows[row_id], False)
            if method == "POST":
                row_id = body.get(tables[table]["id"])
                if row_id in rows:
                    raise Refused(412, "0x80040237 A record with matching key values already exists. Duplicate key.")
                values = self._values(env, table, body)
                rows[row_id] = {"createdon": "2026-12-20T09:00:00Z", **values}
            elif row_id not in rows:
                raise Refused(404, "%s With Id = %s Does Not Exist" % (table, row_id))
            elif method == "PATCH":
                rows[row_id].update(self._values(env, table, body))
            elif method == "DELETE":
                del rows[row_id]
                for t, d in tables.items():                     # Dataverse clears the links that pointed to it
                    for link in [c for c, to in d["links"].items() if to == table]:
                        for r in data[t].values():
                            r[link] = None if r.get(link) == row_id else r.get(link)
            self.writes += 1
            return 204, None

    def _definition(self, tables, table, part, method, body):
        if table not in tables:
            raise Refused(404, "Could not find an entity with name " + table)
        d = tables[table]
        if method == "POST":
            d["columns"][body["LogicalName"]] = body
            self.writes += 1
            return 204, None
        if part == "Attributes":
            return 200, {"value": [*d["columns"].values(), *({"LogicalName": c, "AttributeType": "Lookup"} for c in d["links"])]}
        if part:
            return 200, {"value": [{"ReferencingAttribute": c, "ReferencedEntity": to, "ReferencingEntityNavigationPropertyName": c.title()}
                                   for c, to in d["links"].items()]}
        return 200, {"EntitySetName": d["set"], "PrimaryIdAttribute": d["id"], "PrimaryNameAttribute": d["name"]}

    def _values(self, env, table, body):
        """Check a row as the real service would: known columns, text not too long, links to rows that exist."""
        d, out = self.world[env]["tables"][table], {}
        for key, value in body.items():
            link = next((c for c in d["links"] if key == c.title() + "@odata.bind"), None)
            if link:
                target, to = d["links"][link], re.search(r"\(([\w-]+)\)", value)[1]
                if to not in self.world[env]["rows"][target]:
                    raise Refused(400, "%s With Id = %s Does Not Exist" % (target, to))
                out[link] = to
            elif key not in d["columns"]:
                raise Refused(400, "The property '%s' does not exist on type '%s'" % (key, table))
            elif isinstance(value, str) and len(value) > d["columns"][key].get("MaxLength", 10 ** 6):
                raise Refused(400, "A validation error occurred. The length of the '%s' attribute exceeded the maximum allowed" % key)
            else:
                out[key] = value
        return out

    def _shown(self, env, table, row, notes, select=None):
        d, out = self.world[env]["tables"][table], {}
        for key, value in row.items():
            if key in d["links"]:
                out["_%s_value" % key] = value
                if value and notes:
                    to = d["links"][key]
                    name = self.world[env]["tables"][to]["name"]
                    out["_%s_value%s" % (key, LOGICAL)] = to
                    out["_%s_value%s" % (key, SHOWN)] = self.world[env]["rows"][to].get(value, {}).get(name)
            elif not select or key in select:
                out[key] = value
        return out

    def _page(self, env, table, query, prefer, base):
        rows, size = list(self.world[env]["rows"][table].values()), int((re.search(r"maxpagesize=(\d+)", prefer) or [0, 5000])[1])
        start, select = int(query.get("$skiptoken", ["0"])[0]), query.get("$select", [""])[0]
        page = {"value": [self._shown(env, table, r, "annotations" in prefer, select.split(",") if select else None) for r in rows[start:start + size]]}
        if start + size < len(rows):
            page["@odata.nextLink"] = "%s%s?$skiptoken=%d%s" % (base, self.world[env]["tables"][table]["set"], start + size, ("&$select=" + select) if select else "")
        return page
