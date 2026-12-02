#!/usr/bin/env bash
# Clona los repos de ejemplo en commits fijos. No se versionan: no tienen licencia.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p repos

fetch() {
  local name=$1 url=$2 sha=$3
  if [ ! -d "repos/$name/.git" ]; then
    git clone -q "$url" "repos/$name"
  fi
  git -C "repos/$name" fetch -q origin "$sha"
  git -C "repos/$name" checkout -q --detach "$sha"
  echo "$name @ ${sha:0:7}"
}

fetch paper-repo  https://github.com/emi-dm/SpecKit-Example.git     2d980740978f70761d4c21902e6157bf8be48ac4
fetch product-api https://github.com/mfsimonbrz/spec-kit-example.git 8fffa9d32359d42ae52f3b65d0efab7b719a130f
fetch relego      https://github.com/krusty93/relego.git              6adcca15b862404bf2ebae2b5986268230d6f6c4
