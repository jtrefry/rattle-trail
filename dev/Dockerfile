# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Linux with the Rattle tools, to build and play the game on any computer
# with Docker. See dev/README.md. This is for development only: releases are
# built from merged main.

# The prebuilt Rattle compiler is for Intel and AMD, so Apple computers
# translate it.
FROM --platform=linux/amd64 node:22-bookworm-slim AS node

FROM --platform=linux/amd64 ubuntu:24.04
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl g++ git libstdc++-13-dev python3 rsync tini \
 && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm

# The same compiler, Bazel, and library commits as CI, read from its file.
COPY .github/actions/rattle/action.yml /tmp/action.yml
COPY dev/setup.sh /tmp/setup.sh
# dev/run.sh builds again when tools.yml changes.
RUN sh /tmp/setup.sh /tmp/action.yml /work /usr/local/bin \
 && rm -rf /work/*/.git \
 && cp /tmp/action.yml /work/tools.yml

COPY dev/run.sh /usr/local/bin/game
RUN mkdir -p /work/rattle-trail /cache /repo/node_modules && chown -R ubuntu:ubuntu /work/rattle-trail /cache /repo
USER ubuntu
ENV HOME=/cache/home
WORKDIR /repo
ENTRYPOINT ["tini", "-g", "--", "game"]
CMD ["play"]
