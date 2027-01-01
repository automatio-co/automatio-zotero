"""Reads what the test run left behind and fails when something is missing."""

import json
import sys

result = json.load(open("/tmp/zotero-e2e/result.json", encoding="utf-8"))
print(json.dumps(result, indent=1)[:4000])
assert "error" not in result, result["error"]
for note in (result["item"], result["collection"]):
    assert "<table>" in note and 'href="https://example.com/one"' in note and "working on this" not in note and "正在处理" not in note
assert "<h1>Does standing at work help against back pain?</h1>" in result["item"]
assert result["waiting"] == "[]"
assert result["locale"] == sys.argv[1]

sent = json.load(open("/tmp/zotero-e2e/sent.json", encoding="utf-8"))
assert len(sent) == 2
assert "Standing at work: a trial. Ann Lee. 2021. Journal of Examples. DOI 10.1000/one" in sent[0]["goal"]
assert "Sitting less" not in sent[0]["goal"] and "Sitting less" in sent[1]["goal"]
assert ("## 来源" if result["locale"] == "zh-CN" else "## Sources") in sent[0]["goal"]
print("ALL STEPS PASSED")
