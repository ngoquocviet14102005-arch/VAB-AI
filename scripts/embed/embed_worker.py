"""Local embedding worker (multilingual-e5). Reads JSON lines {"id","texts"} on stdin, writes {"id","vectors"} on stdout.

Vectors are L2-normalised and zero-padded to --dim so they fit the 1536-dim pgvector column; zero padding keeps
cosine similarity identical. Texts must already carry the e5 prefixes ("query: " / "passage: ").
"""
import argparse
import json
import sys

import torch
from transformers import AutoModel, AutoTokenizer


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="intfloat/multilingual-e5-small")
    parser.add_argument("--dim", type=int, default=1536)
    parser.add_argument("--threads", type=int, default=4)
    args = parser.parse_args()
    torch.set_num_threads(args.threads)
    tokenizer = AutoTokenizer.from_pretrained(args.model)
    model = AutoModel.from_pretrained(args.model).eval()
    print(json.dumps({"ready": True, "hidden": model.config.hidden_size}), flush=True)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        request = json.loads(line)
        try:
            batch = tokenizer(request["texts"], max_length=512, padding=True, truncation=True, return_tensors="pt")
            with torch.no_grad():
                hidden = model(**batch).last_hidden_state
            mask = batch["attention_mask"].unsqueeze(-1).to(hidden.dtype)
            pooled = (hidden * mask).sum(1) / mask.sum(1).clamp(min=1e-9)
            pooled = torch.nn.functional.normalize(pooled, p=2, dim=1)
            pad = args.dim - pooled.shape[1]
            if pad < 0:
                raise ValueError("model dimension larger than --dim")
            if pad:
                pooled = torch.nn.functional.pad(pooled, (0, pad))
            print(json.dumps({"id": request["id"], "vectors": pooled.tolist()}), flush=True)
        except Exception as error:  # noqa: BLE001
            print(json.dumps({"id": request.get("id"), "error": str(error)[:300]}), flush=True)


if __name__ == "__main__":
    main()
