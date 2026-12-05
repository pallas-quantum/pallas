# Public Pallas devnet node (chain 3829100). The geth binary is cross-compiled
# from node/client (CGO_ENABLED=0 GOOS=linux) and copied in by deploy.sh.
FROM alpine:3.20
COPY geth-linux-amd64 /usr/local/bin/geth
COPY devnet.json /genesis.json
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /usr/local/bin/geth /entrypoint.sh
EXPOSE 8545
ENTRYPOINT ["/entrypoint.sh"]
