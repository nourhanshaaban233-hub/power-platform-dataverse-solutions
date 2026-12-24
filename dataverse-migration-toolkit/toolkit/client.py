"""One Dataverse environment over its Web API: paged reads, retries, batches, and a guard on every write."""
import json
import re
import time
import urllib.error
import urllib.request
import uuid

API = "/api/data/v9.2/"
LOGICAL = "@Microsoft.Dynamics.CRM.lookuplogicalname"
SHOWN = "@OData.Community.Display.V1.FormattedValue"
PAGE_SIZE = 50
TRIES = 5
WAIT_AGAIN = (429, 502, 503, 504)


class Stopped(SystemExit):
    """The run ends here on purpose. The message says why."""


class Dataverse:
    def __init__(self, name, url, token="", writable=()):
        """writable: the only tables this client may change. Empty means read-only."""
        self.name, self.url, self.token = name, url.rstrip("/"), token
        self.writable = frozenset(writable)
        self._tables = {}
        self.identity = self.url                    # written into backups, so one is never used on another environment

    # reading -----------------------------------------------------------------
    def rows(self, table, columns=None):
        """Every row of a table. Follows the next-page link until there is none."""
        path = self.table(table)["set"] + ("?$select=" + ",".join(columns) if columns else "")
        found, url = [], self.url + API + path
        while url:
            status, _, page = self._call("GET", url, headers={
                "Prefer": 'odata.include-annotations="*",odata.maxpagesize=%d' % PAGE_SIZE})
            if status != 200:
                raise Stopped("STOPPED: could not read %s in %s (%s)" % (table, self.name, status))
            found += page["value"]
            url = page.get("@odata.nextLink")
        return found

    def exists(self, table, row_id):
        t = self.table(table)
        return self._call("GET", "%s%s%s(%s)?$select=%s" % (self.url, API, t["set"], row_id, t["id"]))[0] == 200

    def table(self, table):
        """Set name, key, columns and links of a table, read once from the environment. None if it is missing."""
        if table not in self._tables:
            base = "%s%sEntityDefinitions(LogicalName='%s')" % (self.url, API, table)
            status, _, head = self._call("GET", base)
            if status != 200:
                self._tables[table] = None
                return None
            columns = self._call("GET", base + "/Attributes")[2]["value"]
            links = self._call("GET", base + "/ManyToOneRelationships")[2]["value"]
            self._tables[table] = {
                "set": head["EntitySetName"], "id": head["PrimaryIdAttribute"], "name": head["PrimaryNameAttribute"],
                "columns": {c["LogicalName"]: c for c in columns if c["AttributeType"] != "Lookup"},
                "links": {x["ReferencingAttribute"]: {"to": x["ReferencedEntity"],
                                                      "nav": x["ReferencingEntityNavigationPropertyName"]} for x in links}}
        return self._tables[table]

    # writing -----------------------------------------------------------------
    def guard(self, table):
        if table not in self.writable:
            raise Stopped("STOPPED by guard: this command may not change %s in %s" % (table, self.name))

    def change(self, method, table, row_id, body=None):
        """Change or delete one row. Returns 'OK' or the error text."""
        self.guard(table)
        status, _, answer = self._call(method, "%s%s%s(%s)" % (self.url, API, self.table(table)["set"], row_id), body,
                                       {"If-Match": "*"} if method == "PATCH" else {})
        return "OK" if status in (200, 204) else "ERROR %s %s" % (status, _message(answer))

    def add_column(self, table, definition):
        self.guard(table)
        status, _, answer = self._call("POST", "%s%sEntityDefinitions(LogicalName='%s')/Attributes" % (self.url, API, table), definition)
        self._tables.pop(table, None)
        return "OK" if status in (200, 201, 204) else "ERROR %s %s" % (status, _message(answer))

    def create_many(self, table, bodies):
        """Create up to 100 rows in one request. Returns (status, message) for each row, in the same order."""
        self.guard(table)
        mark, target = "batch_" + uuid.uuid4().hex, self.table(table)["set"]
        parts = ["--%s\r\nContent-Type: application/http\r\nContent-Transfer-Encoding: binary\r\n\r\n"
                 "POST %s%s%s HTTP/1.1\r\nContent-Type: application/json; type=entry\r\n\r\n%s\r\n"
                 % (mark, self.url, API, target, json.dumps(b)) for b in bodies]
        status, headers, text = self._call("POST", self.url + API + "$batch", "".join(parts) + "--%s--\r\n" % mark, {
            "Content-Type": "multipart/mixed; boundary=" + mark, "Prefer": "odata.continue-on-error"}, raw=True)
        if status not in (200, 202):
            return [(-1, "batch refused: %s" % status)] * len(bodies)
        answer_mark = re.search(r'boundary="?([^";\s]+)', headers.get("Content-Type", "")).group(1)
        results = []
        for part in text.split("--" + answer_mark):
            code = re.search(r"HTTP/1\.1 (\d{3})", part)
            if code:
                said = re.search(r'"message"\s*:\s*"((?:[^"\\]|\\.)*)"', part)
                results.append((int(code.group(1)), said.group(1) if said else ""))
        return results if len(results) == len(bodies) else [(-1, "the answers do not match the rows sent")] * len(bodies)

    # network -----------------------------------------------------------------
    def _call(self, method, url, body=None, headers=None, raw=False):
        data = body.encode() if isinstance(body, str) else None if body is None else json.dumps(body).encode()
        head = {"Accept": "application/json", "Content-Type": "application/json",
                "OData-Version": "4.0", "OData-MaxVersion": "4.0", **(headers or {})}
        if self.token:
            head["Authorization"] = "Bearer " + self.token
        for attempt in range(1, TRIES + 1):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, data, head, method=method), timeout=180) as r:
                    text, status, answer_head = r.read().decode(), r.status, r.headers
            except urllib.error.HTTPError as e:
                if e.code in WAIT_AGAIN and attempt < TRIES:
                    time.sleep(float(e.headers.get("Retry-After") or 0.4 * 2 ** attempt))
                    continue
                text, status, answer_head = e.read().decode(), e.code, e.headers
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                if attempt < TRIES:
                    time.sleep(0.4 * 2 ** attempt)
                    continue
                raise Stopped("STOPPED: %s could not be reached after %d tries (%s)" % (self.name, TRIES, e)) from None
            return status, answer_head, text if raw else json.loads(text) if text else {}


def _message(answer):
    return (answer.get("error") or {}).get("message", "") if isinstance(answer, dict) else str(answer)[:200]
