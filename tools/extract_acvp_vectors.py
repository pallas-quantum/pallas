"""Extract the ML-DSA-65 subset of NIST ACVP vectors into the repo.

Source: https://github.com/usnistgov/ACVP-Server
  gen-val/json-files/ML-DSA-keyGen-FIPS204/internalProjection.json
  gen-val/json-files/ML-DSA-sigVer-FIPS204/internalProjection.json

Usage: python -I tools/extract_acvp_vectors.py <dir-with-keyGen.json-and-sigVer.json> <out-dir>

Only the parameter set / interface Aetherion uses is kept:
  keyGen: ML-DSA-65
  sigVer: ML-DSA-65, signatureInterface=external, preHash=pure (FIPS 204 Alg. 3 with context)
"""
import hashlib
import json
import os
import sys

SOURCE = "https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files"


def sha256_file(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def group(doc, **match):
    for g in doc["testGroups"]:
        if all(g.get(k) == v for k, v in match.items()):
            return g
    raise SystemExit(f"no test group matching {match}")


def main(src, out):
    os.makedirs(out, exist_ok=True)
    kg_path = os.path.join(src, "keyGen.json")
    sv_path = os.path.join(src, "sigVer.json")
    keygen = json.load(open(kg_path))
    sigver = json.load(open(sv_path))

    kg = group(keygen, parameterSet="ML-DSA-65")
    kg_out = {
        "source": SOURCE + "/ML-DSA-keyGen-FIPS204/internalProjection.json",
        "sourceSha256": sha256_file(kg_path),
        "vsId": keygen["vsId"],
        "tgId": kg["tgId"],
        "parameterSet": "ML-DSA-65",
        "tests": [{"tcId": t["tcId"], "seed": t["seed"], "pk": t["pk"], "sk": t["sk"]} for t in kg["tests"]],
    }
    sv = group(sigver, parameterSet="ML-DSA-65", signatureInterface="external", preHash="pure")
    sv_out = {
        "source": SOURCE + "/ML-DSA-sigVer-FIPS204/internalProjection.json",
        "sourceSha256": sha256_file(sv_path),
        "vsId": sigver["vsId"],
        "tgId": sv["tgId"],
        "parameterSet": "ML-DSA-65",
        "interface": "external/pure",
        "tests": [
            {k: t[k] for k in ("tcId", "testPassed", "reason", "pk", "message", "context", "signature")}
            for t in sv["tests"]
        ],
    }
    for name, doc in (("acvp-mldsa65-keygen.json", kg_out), ("acvp-mldsa65-sigver.json", sv_out)):
        with open(os.path.join(out, name), "w", newline="\n") as f:
            json.dump(doc, f, indent=1)
            f.write("\n")
        print(f"wrote {name}: {len(doc['tests'])} tests")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
