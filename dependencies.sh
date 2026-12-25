#!/bin/sh

#Project dependencies file
#Final authority on what's required to fully build the project

# byond version
export BYOND_MAJOR=516
export BYOND_MINOR=1694
# SHA-256 of the community mirror's zips for that build (tools/ci/install_byond.sh)
export BYOND_LINUX_SHA256=e2bf06aaa040decfa74fa777611cda94557c5b357ecbe37fb90a00c1ff19bf67
export BYOND_WINDOWS_SHA256=05e7a52ff5c6d7591b654e3e650b7fac6557d868c3faac374f5fbbbcc8ca6a69

#rust_g git tag
export RUST_G_VERSION=7.1.0
# SHA-256 of that release's librust_g.so
export RUST_G_SHA256=af4bd8796db635c0684976b73f68dfe3252e0b7e2bc336d516cba1e19bf4ce5b

# Bun version
export BUN_VERSION=1.2.16

#node version
export NODE_VERSION=22
export NODE_VERSION_PRECISE=22.11.0

# SpacemanDMM git tag
export SPACEMAN_DMM_VERSION=suite-1.11

# Python version for mapmerge, rigmesh sync, and other tools
export PYTHON_VERSION=3.13.1
