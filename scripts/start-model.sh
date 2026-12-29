#!/usr/bin/env bash
set -euo pipefail
work=${RUNNER_TEMP:-${TMPDIR:-/tmp}}/armadillo-inference
mkdir -p "$work"
cd "$work"
download() {
  local url=$1 file=$2 digest=$3
  if ! echo "$digest  $file" | sha256sum --check --status 2>/dev/null; then
    curl --fail --silent --show-error --location --retry 3 "$url" -o "$file.part"
    echo "$digest  $file.part" | sha256sum --check --status
    mv "$file.part" "$file"
  fi
}
download https://github.com/ggml-org/llama.cpp/releases/download/b7330/llama-b7330-bin-ubuntu-x64.tar.gz runtime.tar.gz 5af7bd8a4b949ad025af35ab8387fdb8a463289a35ec0d992354734be1ecd3ca
model=qwen2.5-7b-instruct-q4_k_m
origin=https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/bb5d59e06d9551d752d08b292a50eb208b07ab1f
download "$origin/$model-00001-of-00002.gguf" "$model-00001-of-00002.gguf" dfce12e3862a5283ccfb88221b48480e58745165de856439950d0f22590580db
download "$origin/$model-00002-of-00002.gguf" "$model-00002-of-00002.gguf" 539cf93f78e887edea1c04e2d7d8cdaca9d01dae9c9025bcb8accbe29df3d72a
tar -xzf runtime.tar.gz
server=$(find . -name llama-server -type f -print -quit)
"$server" -m "$model-00001-of-00002.gguf" --host 127.0.0.1 --port 17841 -c 8192 -t 4 --parallel 1 > server.log 2>&1 &
pid=$!
for ((attempt=0; attempt<90; attempt++)); do
  curl --silent --fail http://127.0.0.1:17841/health >/dev/null && exit 0
  if ! kill -0 "$pid" 2>/dev/null; then cat server.log >&2; exit 1; fi
  sleep 1
done
cat server.log >&2
exit 1
